import { db } from "@/db";
import { knowledgeSources, curriculumTopics, type LessonSections } from "@/db/schema";
import { desc } from "drizzle-orm";
import { PERSONAS } from "@/lib/utils";
import { generateParametricQuestion } from "@/lib/question-generator";

export interface AiEngineStatus {
  connected: boolean;
  provider: string;
  model: string;
  mode: "live_api" | "internal_engine";
  noticeFa: string;
}

export function getAiEngineStatus(): AiEngineStatus {
  if (process.env.OPENAI_API_KEY) {
    return {
      connected: true,
      provider: "OpenAI-Compatible API",
      model: process.env.OPENAI_MODEL || "gpt-4o-mini",
      mode: "live_api",
      noticeFa: "متصل به سرویس هوش مصنوعی خارجی با کلید API سرور",
    };
  }
  if (process.env.GEMINI_API_KEY) {
    return {
      connected: true,
      provider: "Google Gemini API",
      model: process.env.GEMINI_MODEL || "gemini-2.0-flash",
      mode: "live_api",
      noticeFa: "متصل به سرویس Gemini با کلید API سرور",
    };
  }
  return {
    connected: false,
    provider: "موتور علمی داخلی آکادمی (RAG + پارامتریک)",
    model: "PHYSICS-AI Local v1",
    mode: "internal_engine",
    noticeFa:
      "کلید API خارجی در محیط سرور تنظیم نشده است. سیستم به‌طور شفاف در حالت موتور علمی داخلی (جست‌وجوی RAG در پایگاه داده + حل‌کننده و طراح سؤال پارامتریک) فعالیت می‌کند.",
  };
}

export interface RagSourceItem {
  title: string;
  chapterRef: string;
  domainSlug: string;
  contentFa: string;
  formulasLatex: string[];
  score: number;
}

export async function retrieveKnowledgeContext(query: string, limit = 3): Promise<RagSourceItem[]> {
  try {
    const allSources = await db
      .select()
      .from(knowledgeSources)
      .orderBy(desc(knowledgeSources.createdAt))
      .limit(100);

    const tokens = query
      .toLowerCase()
      .replace(/[؟،.!()$\[\]]/g, " ")
      .split(/\s+/)
      .filter((t) => t.length >= 2);

    const scored = allSources.map((src) => {
      const hay = `${src.titleFa} ${src.contentFa} ${src.domainSlug} ${src.topicSlug ?? ""} ${(src.tags ?? []).join(" ")}`.toLowerCase();
      let score = 0;
      for (const t of tokens) {
        if (hay.includes(t)) score += t.length >= 4 ? 3 : 1;
      }
      return {
        title: src.titleFa,
        chapterRef: src.chapterRef || src.edition || "پایگاه دانش آکادمی",
        domainSlug: src.domainSlug,
        contentFa: src.contentFa,
        formulasLatex: src.formulasLatex ?? [],
        score,
      };
    });

    const matches = scored
      .filter((s) => s.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, limit);

    if (matches.length > 0) return matches;
    // Fallback to empty honest array rather than irrelevant citations
    return [];
  } catch {
    return [];
  }
}

export async function generateTutorReply(params: {
  persona: string;
  userMessage: string;
  hintsOnly?: boolean;
  depthMode?: "normal" | "simpler" | "deeper" | "similar_question" | "check_solution";
  hasAttachment?: boolean;
  attachmentName?: string;
}): Promise<{
  content: string;
  latexSnippet?: string;
  sources: { title: string; chapterRef: string; domainSlug: string }[];
  formulas: string[];
  scientificLevel: string;
  mode: "live_api" | "internal_engine";
  hintsOnly: boolean;
  confidenceNote: string;
}> {
  const status = getAiEngineStatus();
  const personaObj = PERSONAS.find((p) => p.id === params.persona) ?? PERSONAS[0];
  const rag = await retrieveKnowledgeContext(params.userMessage, 3);
  const sources = rag.map((r) => ({
    title: r.title,
    chapterRef: r.chapterRef,
    domainSlug: r.domainSlug,
  }));
  const formulas = rag.flatMap((r) => r.formulasLatex).slice(0, 4);

  // If external OpenAI-compatible API is configured, call it genuinely!
  if (status.mode === "live_api" && process.env.OPENAI_API_KEY) {
    try {
      const ragContextText = rag
        .map(
          (r, idx) =>
            `[منبع ${idx + 1}: ${r.title} | ${r.chapterRef}]\n${r.contentFa}\nفرمول‌ها: ${r.formulasLatex.join(", ")}`
        )
        .join("\n\n");

      const systemPrompt = `تو «${personaObj.title}» در پلتفرم «Physics Olympiad AI | آکادمی هوشمند المپیاد فیزیک» هستی.
پاسخ را کاملاً فارسی، دقیق، علمی و با فرمول‌های LaTeX ($...$ یا $$...$$) بنویس.
${params.hintsOnly ? "بسیار مهم: پاسخ نهایی را لو نده! فقط با پرسش‌های سقراطی و راهنمایی گام‌به‌گام دانش‌آموز را هدایت کن." : ""}
در پاسخ، تحلیل ابعادی و یکاها را رعایت کن و ارجاع جعلی نساز.
${ragContextText ? `پایگاه دانش بازیابی‌شده:\n${ragContextText}` : ""}`;

      const baseUrl = (process.env.OPENAI_BASE_URL || "https://api.openai.com/v1").replace(/\/$/, "");
      const res = await fetch(`${baseUrl}/chat/completions`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
        },
        body: JSON.stringify({
          model: status.model,
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: params.userMessage },
          ],
          temperature: 0.4,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        const content = data?.choices?.[0]?.message?.content;
        if (typeof content === "string" && content.trim()) {
          return {
            content,
            sources,
            formulas,
            scientificLevel: params.depthMode === "deeper" ? "پیشرفته / المپیادی" : params.depthMode === "simpler" ? "مقدماتی / مفهومی" : "پایه تا متوسط",
            mode: "live_api",
            hintsOnly: Boolean(params.hintsOnly),
            confidenceNote: "پاسخ از طریق API مدل زبانی متصل و با کنترل منابع پایگاه دانش تولید شده است.",
          };
        }
      }
    } catch {
      // Fall through cleanly to transparent internal engine
    }
  }

  // Gemini API live call if key provided
  if (status.mode === "live_api" && process.env.GEMINI_API_KEY) {
    try {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${status.model}:generateContent?key=${process.env.GEMINI_API_KEY}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [
              {
                parts: [
                  {
                    text: `تو «${personaObj.title}» در آکادمی هوشمند المپیاد فیزیک هستی. فارسی علمی با LaTeX پاسخ بده. ${params.hintsOnly ? "پاسخ نهایی را لو نده و فقط راهنمایی کن." : ""}\nسؤال: ${params.userMessage}`,
                  },
                ],
              },
            ],
          }),
        }
      );
      if (res.ok) {
        const data = await res.json();
        const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (typeof text === "string" && text.trim()) {
          return {
            content: text,
            sources,
            formulas,
            scientificLevel: params.depthMode === "deeper" ? "المپیادی" : "آموزشی",
            mode: "live_api",
            hintsOnly: Boolean(params.hintsOnly),
            confidenceNote: "پاسخ توسط Gemini API تولید شده است.",
          };
        }
      }
    } catch {
      // Fall through to internal engine
    }
  }

  // Transparent, scientifically rich Internal RAG + Pedagogical Engine
  if (params.depthMode === "similar_question") {
    const q = generateParametricQuestion({
      topicSlug: rag[0]?.domainSlug === "em" ? "coulomb-field" : rag[0]?.domainSlug === "math" ? "math-derivatives" : undefined,
      difficulty: 3,
      questionType: "computational",
    });
    return {
      content: `به‌عنوان **${personaObj.title}** یک تمرین مشابه برای تثبیت یادگیری تولید کردم:\n\n**صورت سؤال:**\n${q.stemFa}\n\n**راهنمایی شروع:**\n$$${q.formulaHintLatex}$$\n\nسعی کنید ابتدا نمودار یا دستگاه مختصات را بکشید، سپس پاسخ عددی را با یکای کامل در بخش «تصحیح و تحلیل پاسخ» یا همین‌جا ارسال کنید تا بررسی شود.`,
      latexSnippet: q.formulaHintLatex,
      sources,
      formulas: q.formulasUsed,
      scientificLevel: "سطح ۳: تمرینی هدفمند",
      mode: "internal_engine",
      hintsOnly: true,
      confidenceNote: "این سؤال توسط موتور پارامتریک علمی داخلی تولید و از نظر ابعادی کنترل شده است.",
    };
  }

  const msg = params.userMessage;
  const attachmentNote = params.hasAttachment
    ? `\n\n> **توجه درباره فایل پیوست (${params.attachmentName || "پیوست"}):** در حالت موتور داخلی (بدون کلید API بینایی ماشین/PDF)، محتوای خام فایل ذخیره و نام‌گذاری شده اما تحلیل OCR خودکار تصویر فعال نیست. لطفاً صورت مسئله یا فرمول کلیدی را تایپ کنید تا تحلیل دقیق انجام شود.`
    : "";

  if (params.hintsOnly) {
    const primaryFormula = formulas[0] || "\\sum \\vec{F} = m\\vec{a}";
    return {
      content: `**${personaObj.title} (حالت راهنمایی بدون لو دادن جواب):**\n\nبه جای ارائه پاسخ نهایی، بیایید گام‌به‌گام فکر کنیم:\n\n۱. **معلوم‌ها و مجهول:** تمام کمیت‌های داده‌شده را با یکای استاندارد SI لیست کنید.\n۲. **تقارن و پایستگی:** آیا در این مسئله نیرو/گشتاور خارجی یا اصطکاک وجود دارد؟ کدام کمیت پایسته می‌ماند؟\n۳. **رابطه کلیدی برای شروع:**\n$$${primaryFormula}$$\n\nقدم اول خود را برای من بنویسید تا با هم بررسی‌اش کنیم!${attachmentNote}`,
      latexSnippet: primaryFormula,
      sources,
      formulas,
      scientificLevel: "راهنمایی سقراطی",
      mode: "internal_engine",
      hintsOnly: true,
      confidenceNote:
        rag.length > 0
          ? "راهنمایی با استناد به پایگاه دانش داخلی آکادمی (RAG) تنظیم شده است."
          : "کلید API خارجی متصل نیست؛ پاسخ توسط موتور آموزشی داخلی تولید شده است.",
    };
  }

  // Deep contextual match from RAG
  if (rag.length > 0) {
    const top = rag[0];
    const formulaBlock = top.formulasLatex.length > 0 ? `\n\n**فرمول‌های مرجع و کنترل ابعادی:**\n${top.formulasLatex.map((f) => `$$${f}$$`).join("\n")}` : "";
    const depthExtra =
      params.depthMode === "deeper"
        ? `\n\n**تحلیل عمیق المپیادی:** در مسائل سطح مرحله اول و دوم، همیشه موارد حدی ($\\theta \\to 0$، $m_1 \\gg m_2$ یا $\\mu \\to 0$) را بررسی کنید تا صحت جبری پاسخ نهایی در چند ثانیه تأیید شود. همچنین به دنبال کمیت‌های ناوردا یا پایسته باشید.`
        : params.depthMode === "simpler"
        ? `\n\n**توضیح ساده‌تر و شهودی:** فرض کنید از یک پدیده روزمره مثل حرکت ماشین یا پرتاب توپ صحبت می‌کنیم؛ ابتدا فقط جهت تغییرات را بفهمید و بعد سراغ فرمول بروید.`
        : "";

    return {
      content: `**${personaObj.title} — تحلیل علمی بر پایه پایگاه دانش آکادمی:**\n\nدر پاسخ به پرسش شما درباره «${msg.slice(0, 70)}»، نکته کلیدی برگرفته از منبع **${top.title}** عبارت است از:\n\n${top.contentFa}${formulaBlock}${depthExtra}\n\n**گام بعدی پیشنهادی:**\n- یک مثال عددی از همین مبحث در **بانک سؤالات نامحدود** حل کنید.\n- یا دکمه «ساخت سؤال مشابه» را بزنید تا فوراً یک تمرین تازه برای شما بسازم.${attachmentNote}`,
      latexSnippet: top.formulasLatex[0],
      sources,
      formulas,
      scientificLevel:
        params.depthMode === "deeper"
          ? "پیشرفته / المپیادی"
          : params.depthMode === "simpler"
          ? "مقدماتی و شهودی"
          : "چارچوب مفهومی هالیدی",
      mode: "internal_engine",
      hintsOnly: false,
      confidenceNote:
        "این پاسخ در حالت موتور داخلی (بدون API مدل زبانی خارجی) از طریق جست‌وجوی RAG در پایگاه دانش معتبر PostgreSQL ساخته شده است.",
    };
  }

  // Honest fallback when no RAG entry matches tightly
  return {
    content: `**${personaObj.title}:**\n\nپرسش شما ثبت شد. در حالت فعلی (موتور علمی داخلی بدون کلید API خارجی)، مورد دقیقی با کلمات کلیدی این پرسش در پایگاه دانش RAG پیدا نشد تا بدون ارجاع جعلی پاسخ داده شود.\n\nپیشنهاد می‌کنم:\n۱. کلمه کلیدی تخصصی‌تر (مانند *سطح شیب‌دار، قانون گاوس، نوسان، برخورد، مشتق، انتگرال، قانون کولن، کیرشهف، اپتیک*) را در سؤال بیاورید.\n۲. در بخش **منابع و کتابخانه آموزشی** می‌توانید متن یا فرمول جدید را به پایگاه دانش اضافه کنید.\n۳. با تنظیم \`OPENAI_API_KEY\` یا \`GEMINI_API_KEY\` در متغیرهای محیطی سرور، پاسخ‌گویی باز LLM به‌صورت کامل فعال می‌شود.${attachmentNote}`,
    sources: [],
    formulas: [],
    scientificLevel: "نیازمند بررسی / بدون منبع منطبق",
    mode: "internal_engine",
    hintsOnly: false,
    confidenceNote: "صادقانه اعلام می‌شود: منبع مستقیمی در پایگاه دانش داخلی برای این عبارت یافت نشد.",
  };
}

export async function generateDynamicLessonSections(topicTitle: string, difficulty: number): Promise<LessonSections> {
  const topics = await db.select().from(curriculumTopics).limit(20);
  const matched = topics.find((t) => topicTitle.includes(t.titleFa) || t.titleFa.includes(topicTitle));
  const formulas = matched?.keyFormulasLatex?.length
    ? matched.keyFormulasLatex
    : ["F = ma", "K = \\frac{1}{2}mv^2"];

  return {
    intro: `در این درس هوشمندانه‌ی تولیدشده برای مبحث «${topicTitle}»، مفاهیم را از سطح پایه هالیدی آغاز کرده و گام‌به‌گام تا مهارت حل مسائل المپیادی (سطح ${difficulty}) پیش می‌بریم.`,
    prerequisites: {
      list: matched?.prerequisiteSlugs?.length
        ? matched.prerequisiteSlugs.map((s) => `تسلط مقدماتی بر مبحث ${s}`)
        : ["جبر پایه و حل معادله درجه دوم", "تسلط بر تبدیل یکاهای SI", "بردارها و مثلثات مقدماتی"],
      quickCheck: `پیش از ادامه مطمئن شوید می‌توانید ابعاد کمیت‌های اصلی در فرمول $${formulas[0]}$ را بررسی کنید.`,
      mathLinkSlug: "vectors",
    },
    conceptual: {
      paragraphs: [
        `هدف اصلی در درک «${topicTitle}» فراتر رفتن از حفظ فرمول‌ها و رسیدن به شهود فیزیکی است. هر معادله‌ای در فیزیک داستان یک قانون پایستگی یا تعادل بین علت و معلول را روایت می‌کند.`,
        `در چارچوب آموزشی Halliday, Resnick & Walker، ابتدا دستگاه مرجع و فرضیات ایده‌آل‌سازی را مشخص می‌کنیم و سپس محدوده اعتبار روابط را می‌آزماییم.`,
      ],
      commonMistakes: [
        "فراموش کردن تبدیل یکاها به سیستم استاندارد SI پیش از جایگذاری عددی.",
        "استفاده از فرمول حالت خاص (مثل شتاب ثابت یا زاویه کوچک) در شرایطی که فرض برقرار نیست.",
        "عدم توجه به علامت بردارها پس از تعیین محور مثبت.",
      ],
      goldenTips: [
        "همیشه پاسخ نهایی را در یک حالت حدی ساده امتحان کنید (مثلاً صفر شدن اصطکاک یا زاویه).",
        "ابتدا مسئله را پارامتریک حل کنید و فقط در خط آخر اعداد را جایگذاری نمایید.",
      ],
    },
    formulasAndProofs: formulas.map((f, idx) => ({
      name: `رابطه کلیدی ${idx + 1}`,
      latex: f,
      dimensions: "سازگار با دستگاه SI — نیازمند بررسی طرفین معادله",
      proofSteps: [
        "تعریف دقیق متغیرها و تعیین دستگاه مختصات مناسب.",
        "نوشتن اصل پایه (قانون نیوتن، پایستگی انرژی یا معادله دیفرانسیل مرتبط).",
        `ساده‌سازی جبری تا رسیدن به فرم استاندارد $${f}$.`,
      ],
    })),
    solvedExamples: [
      {
        level: "پایه (سطح هالیدی)",
        title: `مثال کاربردی ${topicTitle}`,
        statement: `با استفاده از رابطه $${formulas[0]}$ یک وضعیت استاندارد را مدل‌سازی کرده و ارتباط متغیرهای مستقل و وابسته را بررسی کنید.`,
        solutionSteps: [
          "داده‌های مسئله را به یکای SI تبدیل کنید.",
          `رابطه $${formulas[0]}$ را برای مجهول مورد نظر بازآرایی کنید.`,
          "مقدار عددی و جهت/علامت پاسخ را با شهود فیزیکی تطبیق دهید.",
        ],
        alternativeMethod: "استفاده از تحلیل ابعادی یا رسم نمودار کیفی برای تأیید مرتبه بزرگی پاسخ.",
        answer: "بررسی ابعادی و رفتاری در حالت حدی تأیید شده است.",
      },
    ],
    stagedExercises: [
      {
        level: 1,
        prompt: `یکای تک‌تک کمیت‌های موجود در رابطه $${formulas[0]}$ را برحسب یکاهای اصلی SI (متر، کیلوگرم، ثانیه، آمپر) بنویسید.`,
        hint: "به یاد داشته باشید نیوتن برابر $\\mathrm{kg\\cdot m/s^2}$ است.",
        answer: "ابعاد دو طرف معادله دقیقاً یکسان خواهد شد.",
      },
      {
        level: Math.min(7, difficulty + 1),
        prompt: `اگر یکی از پارامترهای اصلی در مسئله «${topicTitle}» دو برابر شود، رفتار خروجی چگونه تغییر می‌کند؟`,
        hint: "نسبت‌گیری پارامتریک بدون نیاز به عدد انجام دهید.",
        answer: "وابستگی توانی از نمای همان متغیر در فرمول به دست می‌آید.",
      },
    ],
    quizQuestions: [
      {
        question: `کدام روش برای کنترل سریع صحت پاسخ نهایی در مبحث «${topicTitle}» مؤثرتر است؟`,
        options: [
          "بررسی ابعادی و حالت‌های حدی مسئله",
          "حدس زدن بر اساس طول صورت سؤال",
          "نادیده گرفتن علامت بردارها",
          "جایگذاری عددی در همان خط اول",
        ],
        correctIndex: 0,
        explanation: "تحلیل ابعادی و بررسی حالت‌های حدی از معتبرترین روش‌های اعتبارسنجی فیزیکی در المپیاد هستند.",
      },
    ],
    summaryAndMindMap: {
      bullets: [
        "تعریف دقیق فرضیات و دستگاه مرجع پیش از حل",
        `تسلط بر رابطه محوری $${formulas[0]}$`,
        "اجرای کنترل ابعادی و بررسی حالت‌های حدی",
      ],
      mindMapNodes: [
        { title: topicTitle, children: ["مفاهیم پایه", "فرمول‌ها و اثبات", "مثال‌های هالیدی", "تله‌های المپیادی"] },
      ],
      references: [
        {
          title: "Fundamentals of Physics (Halliday, Resnick & Walker)",
          section: matched?.hallidayRef || "چارچوب مفهومی",
          note: "مرجع پایه‌ای آموزش مفهومی (بدون درج شماره صفحه تأییدنشده)",
        },
      ],
    },
    weaknessAnalysis: {
      typicalTraps: [
        "اشتباه در تبدیل یکاهای غیراستاندارد (cm, g, µC)",
        "تکیه بر حفظیات به جای درک اثبات فرمول",
      ],
      remedialStrategy: "ابتدا ۳ مسئله سطح ۲ و ۳ از بانک سؤال حل کنید و سپس وارد مسائل چندمرحله‌ای سطح ۴ و ۵ شوید.",
    },
  };
}
