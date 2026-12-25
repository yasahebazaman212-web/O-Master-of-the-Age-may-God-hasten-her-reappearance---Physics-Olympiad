import "dotenv/config";
import bcrypt from "bcryptjs";
import { db } from "./index";
import {
  users,
  curriculumDomains,
  curriculumTopics,
  lessons,
  questions,
  exams,
  knowledgeSources,
  lessonProgress,
  submissions,
  studyPlans,
  chatThreads,
  chatMessages,
  type LessonSections,
  type HallidayAlignment,
} from "./schema";
import { eq } from "drizzle-orm";

async function seed() {
  console.log("🌱 در حال بذرپاشی پایگاه داده Physics Olympiad AI...");

  // 1. Users (idempotent)
  const studentPass = await bcrypt.hash("Physics1404!", 10);
  const adminPass = await bcrypt.hash("AdminPhysics1404!", 10);

  await db
    .insert(users)
    .values([
      {
        name: "سارا رضایی",
        email: "sara.rezaei@physicsai.ir",
        passwordHash: studentPass,
        role: "student",
        grade: "11",
        targetOlympiad: "stage1",
        dailyFreeMinutes: 120,
        mathLevel: 3,
        physicsLevel: 3,
        avatarInitials: "سر",
      },
      {
        name: "استاد مدیر آکادمی",
        email: "admin@physicsai.ir",
        passwordHash: adminPass,
        role: "admin",
        grade: "12",
        targetOlympiad: "international",
        dailyFreeMinutes: 180,
        mathLevel: 5,
        physicsLevel: 5,
        avatarInitials: "ام",
      },
    ])
    .onConflictDoNothing({ target: users.email });

  const [studentUser] = await db
    .select()
    .from(users)
    .where(eq(users.email, "sara.rezaei@physicsai.ir"))
    .limit(1);

  // 2. Domains
  const domainData = [
    {
      slug: "mechanics",
      titleFa: "مکانیک کلاسیک",
      subtitleFa: "از حرکت‌شناسی و قوانین نیوتن تا دینامیک دورانی، گرانش و نوسان",
      icon: "Orbit",
      colorToken: "cyan",
      orderIndex: 1,
    },
    {
      slug: "em",
      titleFa: "الکتریسیته و مغناطیس",
      subtitleFa: "الکترواستاتیک، قانون گاوس، خازن، مدارهای کیرشهف و القای الکترومغناطیسی",
      icon: "Zap",
      colorToken: "amber",
      orderIndex: 2,
    },
    {
      slug: "other",
      titleFa: "ترمودینامیک، امواج، اپتیک و فیزیک نوین",
      subtitleFa: "گرما و گازهای کامل، امواج مکانیکی و صوت، نورشناسی هندسی و موجی، نسبیت و کوانتوم پایه",
      icon: "Waves",
      colorToken: "teal",
      orderIndex: 3,
    },
    {
      slug: "math",
      titleFa: "آکادمی ریاضیات فیزیک",
      subtitleFa: "۱۰ فصل کامل از جبر پایه تا مشتق، انتگرال، معادلات دیفرانسیل و ریاضیات المپیادی",
      icon: "Sigma",
      colorToken: "indigo",
      orderIndex: 4,
    },
  ];

  await db
    .insert(curriculumDomains)
    .values(domainData)
    .onConflictDoNothing({ target: curriculumDomains.slug });

  const allDomains = await db.select().from(curriculumDomains);
  const domainMap = new Map(allDomains.map((d) => [d.slug, d.id]));

  const defaultAlignment = (req: string, focus: string, beyond: string, prereqs: string[]): HallidayAlignment => ({
    required: req,
    olympiadFocus: focus,
    beyondHalliday: beyond,
    mathPrereqs: prereqs,
    essentialExercises: "ابتدا تمرین‌های مفهومی پایه و سپس مسائل چندمرحله‌ای و ترکیبی را بدون دیدن پاسخ حل کنید.",
  });

  // 3. Comprehensive Topics (ALL requested Mechanics + E&M + Other + 10 Math chapters)
  const topicsData = [
    // --- Mechanics (19 topics) ---
    {
      domainSlug: "mechanics",
      slug: "units-dimensions",
      titleFa: "کمیت‌های فیزیکی، یکاها و تحلیل ابعادی",
      descriptionFa: "دستگاه بین‌المللی SI، تبدیل یکاها، رقم‌های بامعنا و قدرت تحلیل ابعادی در المپیاد.",
      orderIndex: 1,
      prerequisiteSlugs: [],
      hallidayRef: "مبانی اندازه‌گیری — Halliday, Resnick & Walker",
      keyFormulasLatex: ["[F] = MLT^{-2}", "[E] = ML^2T^{-2}", "x = \\frac{1}{2}at^2"],
      difficulty: 1,
      hallidayAlignment: defaultAlignment("تعریف یکاهای اصلی و فرعی، تبدیل یکا", "تخمین مرتبه بزرگی و کشف فرمول با تحلیل ابعادی", "قضیه باکینگهام پای (Π-Theorem)", ["توان‌ها و لگاریتم"]),
    },
    {
      domainSlug: "mechanics",
      slug: "vectors-mechanics",
      titleFa: "بردارها و جبر برداری",
      descriptionFa: "تجزیه بردارها، بردار یکه، جمع برداری، ضرب داخلی و ضرب خارجی در فیزیک.",
      orderIndex: 2,
      prerequisiteSlugs: ["units-dimensions"],
      hallidayRef: "فصل بردارها — چارچوب مفهومی هالیدی",
      keyFormulasLatex: "\\vec{A}\\cdot\\vec{B}=AB\\cos\\theta|\\vec{A}\\times\\vec{B}|=AB\\sin\\theta".split("|"),
      difficulty: 1,
      hallidayAlignment: defaultAlignment("جمع و تجزیه مؤلفه‌ای و ضرب داخلی و خارجی", "تغییر دستگاه مختصات برای ساده‌سازی مسائل", "هندسه برداری سه‌بعدی و مشتق‌گیری از بردار یکه", ["مثلثات", "مختصات دکارتی"]),
    },
    {
      domainSlug: "mechanics",
      slug: "kinematics-1d",
      titleFa: "حرکت‌شناسی یک‌بعدی و نمودارها",
      descriptionFa: "مکان، سرعت و شتاب لحظه‌ای و متوسط، حرکت با شتاب ثابت و تحلیل نمودارهای حرکت.",
      orderIndex: 3,
      prerequisiteSlugs: ["units-dimensions"],
      hallidayRef: "حرکت در یک راستای مستقیم — چارچوب مفهومی هالیدی",
      keyFormulasLatex: ["v = \\frac{dx}{dt}", "a = \\frac{dv}{dt} = v\\frac{dv}{dx}", "\\Delta x = v_0 t + \\frac{1}{2}at^2", "v^2 - v_0^2 = 2a\\Delta x"],
      difficulty: 2,
      hallidayAlignment: defaultAlignment("معادلات شتاب ثابت و تفسیر هندسی شیب و مساحت", "استفاده از $a=v\\frac{dv}{dx}$ و حرکت با شتاب متغیر", "معادلات دیفرانسیل حرکت با مقاومت هوا", ["مشتق", "انتگرال معین"]),
    },
    {
      domainSlug: "mechanics",
      slug: "kinematics-2d",
      titleFa: "حرکت‌شناسی دوبعدی و پرتابی",
      descriptionFa: "حرکت در صفحه، حرکت پرتابی، معادله مسیر سهموی و بیشینه بُرد و ارتفاع.",
      orderIndex: 4,
      prerequisiteSlugs: ["vectors-mechanics", "kinematics-1d"],
      hallidayRef: "حرکت در دو و سه بعد — چارچوب مفهومی هالیدی",
      keyFormulasLatex: ["R = \\frac{v_0^2 \\sin(2\\theta)}{g}", "H_{\\max} = \\frac{v_0^2 \\sin^2\\theta}{2g}", "y = x\\tan\\theta - \\frac{gx^2}{2v_0^2\\cos^2\\theta}"],
      difficulty: 3,
      hallidayAlignment: defaultAlignment("تجزیه حرکت پرتابی به دو حرکت مستقل افقی و قائم", "پرتاب روی سطح شیب‌دار و پوش سهمی ایمنی", "مختصات قطبی و انحنای مسیر", ["مثلثات", "معادله سهمی"]),
    },
    {
      domainSlug: "mechanics",
      slug: "relative-motion",
      titleFa: "حرکت نسبی و تبدیل گالیله",
      descriptionFa: "سرعت و شتاب نسبی، مسائل قایق در رودخانه، باران و کوتاه‌ترین فاصله دو متحرک.",
      orderIndex: 5,
      prerequisiteSlugs: ["vectors-mechanics", "kinematics-2d"],
      hallidayRef: "بخش حرکت نسبی — چارچوب مفهومی هالیدی",
      keyFormulasLatex: ["\\vec{v}_{AC} = \\vec{v}_{AB} + \\vec{v}_{BC}", "\\vec{a}_{AC} = \\vec{a}_{AB} + \\vec{a}_{BC}"],
      difficulty: 3,
      hallidayAlignment: defaultAlignment("مثلث برداری سرعت نسبی", "انتخاب هوشمندانه دستگاه مرجع برای کوتاه کردن حل", "شتاب کوریولیس در دستگاه‌های چرخان", ["جمع برداری", "هندسه"]),
    },
    {
      domainSlug: "mechanics",
      slug: "newtons-laws",
      titleFa: "قوانین نیوتن، اصطکاک و نمودار جسم آزاد",
      descriptionFa: "قوانین اول تا سوم نیوتن، نیروی کشش نخ، قرقره‌ها، قیدها و اصطکاک ایستایی و جنبشی.",
      orderIndex: 6,
      prerequisiteSlugs: ["vectors-mechanics", "kinematics-1d"],
      hallidayRef: "نیرو و حرکت — چارچوب مفهومی هالیدی",
      keyFormulasLatex: ["\\sum \\vec{F} = m\\vec{a}", "f_s \\le \\mu_s N", "f_k = \\mu_k N"],
      difficulty: 3,
      hallidayAlignment: defaultAlignment("رسم FBD، اصطکاک و کاربرد قوانین نیوتن", "قیدهای سینماتیکی قرقره‌های مرکب و دستگاه‌های نالخت", "مکانیک لاگرانژی (آشنایی مقدماتی)", ["بردارها", "دستگاه معادلات"]),
    },
    {
      domainSlug: "mechanics",
      slug: "inclined-plane",
      titleFa: "سطح شیب‌دار و گوه متحرک",
      descriptionFa: "حرکت بلوک روی سطح شیب‌دار ثابت و شتابدار، زاویه اصطکاک و بررسی آستانه لغزش.",
      orderIndex: 7,
      prerequisiteSlugs: ["newtons-laws"],
      hallidayRef: "کاربرد قوانین نیوتن روی سطح شیب‌دار",
      keyFormulasLatex: ["N = mg\\cos\\theta", "a = g(\\sin\\theta - \\mu_k\\cos\\theta)", "\\mu_s = \\tan\\theta_c"],
      difficulty: 4,
      hallidayAlignment: defaultAlignment("تجزیه وزن در راستای موازی و عمود بر سطح", "گوه آزاد روی سطح افقی و نیروی مجازی در دستگاه نالخت", "قیدهای هولونومیک دو جسم متصل", ["مثلثات", "دستگاه معادلات"]),
    },
    {
      domainSlug: "mechanics",
      slug: "circular-motion",
      titleFa: "حرکت دایره‌ای یکنواخت و غیریکنواخت",
      descriptionFa: "شتاب مرکزگرا، شتاب مماسی، جاده‌های شیب‌دار، آونگ مخروطی و شرط حفظ تماس.",
      orderIndex: 8,
      prerequisiteSlugs: ["newtons-laws"],
      hallidayRef: "حرکت دایره‌ای و کاربردهای نیوتن",
      keyFormulasLatex: ["a_c = \\frac{v^2}{r} = r\\omega^2", "a_t = \\frac{dv}{dt}", "F_c = m\\frac{v^2}{r}"],
      difficulty: 3,
      hallidayAlignment: defaultAlignment("رابطه شتاب مرکزگرا و نیروی خالص شعاعی", "حرکت در دایره قائم و جدا شدن جسم از مسیر منحنی", "شعاع انحنای مسیرهای دلخواه", ["بردارها", "مشتق"]),
    },
    {
      domainSlug: "mechanics",
      slug: "work-energy",
      titleFa: "کار، انرژی و پایستگی انرژی مکانیکی",
      descriptionFa: "کار نیروی ثابت و متغیر، انرژی جنبشی، انرژی پتانسیل و نیروهای پایستار و ناپایستار.",
      orderIndex: 9,
      prerequisiteSlugs: ["newtons-laws"],
      hallidayRef: "انرژی جنبشی، کار و پایستگی انرژی",
      keyFormulasLatex: ["W = \\int \\vec{F}\\cdot d\\vec{r}", "W_{\\text{net}} = \\Delta K", "U_s = \\frac{1}{2}kx^2", "F(x) = -\\frac{dU}{dx}"],
      difficulty: 3,
      hallidayAlignment: defaultAlignment("قضیه کار و انرژی و نمودارهای انرژی پتانسیل", "تحلیل نقاط تعادل پایدار/ناپایدار و نوسان کوچک پیرامون کمینه $U(x)$", "توابع پتانسیل چندمتغیره و گرادیان", ["انتگرال", "ضرب داخلی", "مشتق"]),
    },
    {
      domainSlug: "mechanics",
      slug: "momentum-collisions",
      titleFa: "تکانه، ضربه، برخوردها و مرکز جرم",
      descriptionFa: "پایستگی تکانه خطی، برخوردهای کشسان و ناکشسان یک‌بعدی و دوبعدی، سیستم‌های با جرم متغیر.",
      orderIndex: 10,
      prerequisiteSlugs: ["work-energy"],
      hallidayRef: "مرکز جرم و تکانه خطی",
      keyFormulasLatex: ["\\vec{J} = \\int \\vec{F}\\,dt = \\Delta\\vec{p}", "\\vec{r}_{\\text{cm}} = \\frac{\\sum m_i \\vec{r}_i}{M}", "e = \\frac{v_{2f}-v_{1f}}{v_{1i}-v_{2i}}"],
      difficulty: 4,
      hallidayAlignment: defaultAlignment("پایستگی تکانه و محاسبه مرکز جرم", "بررسی برخورد در دستگاه مرکز جرم (CM Frame)", "جرم کاهش‌یافته و معادله موشک (تسیولکوفسکی)", ["انتگرال", "مجموع‌گیری"]),
    },
    {
      domainSlug: "mechanics",
      slug: "rotational-dynamics",
      titleFa: "تعادل، گشتاور و دینامیک دورانی",
      descriptionFa: "لختی دورانی، قضیه محورهای موازی، گشتاور، غلتش بدون لغزش و پایستگی تکانه زاویه‌ای.",
      orderIndex: 11,
      prerequisiteSlugs: ["momentum-collisions"],
      hallidayRef: "دوران، غلتش، گشتاور و تکانه زاویه‌ای",
      keyFormulasLatex: ["\\vec{\\tau} = \\vec{r}\\times\\vec{F} = I\\vec{\\alpha}", "I = I_{\\text{cm}} + Md^2", "K = \\frac{1}{2}Mv_{\\text{cm}}^2 + \\frac{1}{2}I_{\\text{cm}}\\omega^2", "\\vec{L} = \\vec{r}\\times\\vec{p}"],
      difficulty: 5,
      hallidayAlignment: defaultAlignment("تعادل استاتیکی، محاسبه گشتاور و انرژی دورانی", "انتخاب هوشمندانه نقطه محور لحظه‌ای چرخش (IC) و برخورد دورانی", "تانسور لختی و ژیروسکوپ", ["ضرب خارجی", "انتگرال"]),
    },
    {
      domainSlug: "mechanics",
      slug: "gravitation",
      titleFa: "گرانش و قوانین کپلر",
      descriptionFa: "قانون گرانش عمومی نیوتن، سرعت فرار، مدارهای بیضوی، قضیه پوسته و انرژی مؤثر.",
      orderIndex: 12,
      prerequisiteSlugs: ["circular-motion", "work-energy"],
      hallidayRef: "گرانش جهانی — چارچوب مفهومی هالیدی",
      keyFormulasLatex: ["F = G\\frac{Mm}{r^2}", "U = -G\\frac{Mm}{r}", "T^2 = \\frac{4\\pi^2}{GM}a^3", "v_e = \\sqrt{\\frac{2GM}{R}}"],
      difficulty: 5,
      hallidayAlignment: defaultAlignment("قوانین کپلر و انرژی پتانسیل گرانشی", "انتقال مداری هوهمان و تغییر جزئی در مدار", "معادله مدار در مختصات قطبی و بردار لاپلاس-رونگه-لنتس", ["مختصات قطبی", "انتگرال"]),
    },
    {
      domainSlug: "mechanics",
      slug: "shm-oscillations",
      titleFa: "نوسان و حرکت هماهنگ ساده (SHM)",
      descriptionFa: "جرم و فنر، آونگ ساده و فیزیکی، روش انرژی برای یافتن بسامد، نوسان میرا و تشدید.",
      orderIndex: 13,
      prerequisiteSlugs: ["rotational-dynamics"],
      hallidayRef: "نوسان‌ها — چارچوب مفهومی هالیدی",
      keyFormulasLatex: ["\\ddot{x} + \\omega^2 x = 0", "T_{\\text{spring}} = 2\\pi\\sqrt{\\frac{m}{k}}", "T_{\\text{pend}} = 2\\pi\\sqrt{\\frac{L}{g}}", "T_{\\text{phys}} = 2\\pi\\sqrt{\\frac{I}{mgd}}"],
      difficulty: 4,
      hallidayAlignment: defaultAlignment("معادله حرکت هماهنگ، فاز و انرژی نوسانی", "یافتن دوره تناوب نوسان‌های کوچک سیستم‌های ترکیبی", "نوسانگرهای کوپل‌شده و مدهای نرمال", ["معادلات دیفرانسیل", "تقریب زاویه کوچک"]),
    },

    // --- Electricity & Magnetism ---
    {
      domainSlug: "em",
      slug: "coulomb-field",
      titleFa: "بار الکتریکی، قانون کولن و میدان الکتریکی",
      descriptionFa: "کوانتیده بودن بار، برهم‌نهی نیروها، میدان الکتریکی توزیع‌های نقطه‌ای و پیوسته بار.",
      orderIndex: 1,
      prerequisiteSlugs: ["vectors-mechanics"],
      hallidayRef: "بار الکتریکی و میدان‌های الکتریکی",
      keyFormulasLatex: ["F = \\frac{1}{4\\pi\\varepsilon_0}\\frac{|q_1 q_2|}{r^2}", "\\vec{E} = \\frac{1}{4\\pi\\varepsilon_0}\\int \\frac{dq}{r^2}\\hat{r}"],
      difficulty: 3,
      hallidayAlignment: defaultAlignment("محاسبه میدان حلقه، میله و دیسک باردار", "استفاده از تقارن و انتگرال‌گیری هوشمند", "روش بار تصویر در المپیاد مرحله دوم", ["بردارها", "انتگرال"]),
    },
    {
      domainSlug: "em",
      slug: "gauss-capacitor",
      titleFa: "قانون گاوس، پتانسیل الکتریکی و خازن‌ها",
      descriptionFa: "شار الکتریکی، قانون گاوس در تقارن‌های کروی/استوانه‌ای/صفحه‌ای، پتانسیل و انرژی خازن.",
      orderIndex: 2,
      prerequisiteSlugs: ["coulomb-field"],
      hallidayRef: "قانون گاوس، پتانسیل الکتریکی و ظرفیت خازنی",
      keyFormulasLatex: ["\\oint \\vec{E}\\cdot d\\vec{A} = \\frac{q_{\\text{enc}}}{\\varepsilon_0}", "V_b - V_a = -\\int_a^b \\vec{E}\\cdot d\\vec{l}", "C = \\frac{Q}{V}", "U_C = \\frac{1}{2}CV^2"],
      difficulty: 4,
      hallidayAlignment: defaultAlignment("محاسبه میدان با سطوح گاوسی و ترکیب خازن‌ها", "فشار الکترواستاتیکی و انرژی میدان در دی‌الکتریک‌ها", "فرم دیفرانسیلی قانون گاوس $\\nabla\\cdot\\vec{E}=\\rho/\\varepsilon_0$", ["انتگرال", "تقارن هندسی"]),
    },
    {
      domainSlug: "em",
      slug: "dc-circuits",
      titleFa: "جریان، مقاومت، توان و قوانین کیرشهف",
      descriptionFa: "قانون اهم، مقاومت معادل، قوانین KVL و KCL، مدارهای RC و روش‌های تقارن در مدار.",
      orderIndex: 3,
      prerequisiteSlugs: ["gauss-capacitor"],
      hallidayRef: "جریان، مقاومت و مدارها",
      keyFormulasLatex: ["V = IR", "P = IV = I^2R = \\frac{V^2}{R}", "\\sum I_{\\text{in}} = \\sum I_{\\text{out}}", "q(t) = C\\mathcal{E}(1 - e^{-t/RC})"],
      difficulty: 3,
      hallidayAlignment: defaultAlignment("قوانین کیرشهف و مدارهای تک‌حلقه‌ای و چندحلقه‌ای", "مدارهای نامتناهی، تبدیل مثلث-ستاره و تقارن پتانسیل", "آنالیز گره‌ای ماتریسی و تئوری تونن-نورتون", ["دستگاه معادلات", "لگاریتم و نمایی"]),
    },
    {
      domainSlug: "em",
      slug: "magnetic-induction",
      titleFa: "میدان مغناطیسی، نیروی لورنتس و القای الکترومغناطیسی",
      descriptionFa: "نیروی مغناطیسی روی بار و سیم، قوانین بیوساوار و آمپر، قانون فارادی و لنز و خودالقایی.",
      orderIndex: 4,
      prerequisiteSlugs: ["dc-circuits", "vectors-mechanics"],
      hallidayRef: "میدان‌های مغناطیسی و القا",
      keyFormulasLatex: ["\\vec{F} = q(\\vec{E} + \\vec{v}\\times\\vec{B})", "\\oint \\vec{B}\\cdot d\\vec{l} = \\mu_0 I_{\\text{enc}}", "\\mathcal{E} = -\\frac{d\\Phi_B}{dt}"],
      difficulty: 5,
      hallidayAlignment: defaultAlignment("حرکت مارپیچی بار در میدان، بیوساوار و فارادی", "ریل‌های رسانا با خودالقایی و پایداری مدار LC", "معادلات ماکسول و امواج الکترومغناطیسی", ["ضرب خارجی", "مشتق", "معادلات دیفرانسیل"]),
    },

    // --- Other Physics ---
    {
      domainSlug: "other",
      slug: "thermodynamics",
      titleFa: "گرما، گازهای کامل و ترمودینامیک",
      descriptionFa: "قانون گاز ایده‌آل، ظرفیت گرمایی، قانون اول و دوم ترمودینامیک، فرایندهای آرمانی و چرخه کارنو.",
      orderIndex: 1,
      prerequisiteSlugs: ["work-energy"],
      hallidayRef: "دما، گرما و قوانین ترمودینامیک",
      keyFormulasLatex: ["PV = nRT", "Q = \\Delta E_{\\text{int}} + W", "W = \\int P\\,dV", "\\eta_{\\text{Carnot}} = 1 - \\frac{T_C}{T_H}"],
      difficulty: 4,
      hallidayAlignment: defaultAlignment("فرایندهای همدما، بی‌دررو، هم‌حجم و هم‌فشار", "فرایندهای پلی‌تروپیک و تحلیل آنتروپی در چرخه‌ها", "توزیع ماکسول-بولتزمن و مکانیک آماری مقدماتی", ["لگاریتم", "انتگرال"]),
    },
    {
      domainSlug: "other",
      slug: "waves-sound",
      titleFa: "امواج مکانیکی، صوت و تداخل",
      descriptionFa: "معادله موج، امواج ایستاده در تار و لوله، اثر دوپلر، تداخل و پراش امواج.",
      orderIndex: 2,
      prerequisiteSlugs: ["shm-oscillations"],
      hallidayRef: "امواج I و II — چارچوب مفهومی هالیدی",
      keyFormulasLatex: ["y(x,t) = A\\sin(kx - \\omega t + \\phi)", "v = \\sqrt{\\frac{T}{\\mu}}", "f' = f\\frac{v \\pm v_D}{v \\mp v_S}"],
      difficulty: 4,
      hallidayAlignment: defaultAlignment("تندی موج، تداخل سازنده/مخرب و دوپلر", "امپدانس موجی و بازتاب/عبور در مرز دو محیط", "مشتقات جزئی و معادله موج دالامبر", ["مثلثات", "مشتق جزئی"]),
    },
    {
      domainSlug: "other",
      slug: "optics",
      titleFa: "نور، اپتیک هندسی و موجی",
      descriptionFa: "قانون اسنل، آینه‌ها و عدسی‌های نازک، آزمایش دو شکاف یانگ و لایه‌های نازک.",
      orderIndex: 3,
      prerequisiteSlugs: ["waves-sound"],
      hallidayRef: "تصویرها، تداخل و پراش — چارچوب مفهومی هالیدی",
      keyFormulasLatex: ["n_1\\sin\\theta_1 = n_2\\sin\\theta_2", "\\frac{1}{f} = \\frac{1}{p} + \\frac{1}{i}", "d\\sin\\theta = m\\lambda"],
      difficulty: 3,
      hallidayAlignment: defaultAlignment("ردیابی پرتو، فرمول عدسی‌ها و تداخل یانگ", "اصل فرما، مسیر نوری متغیر (سراب) و ماتریس‌های ABCD", "اپتیک فوریه و پراش فرنل", ["مثلثات", "تقریب زاویه کوچک"]),
    },
    {
      domainSlug: "other",
      slug: "modern-physics",
      titleFa: "فیزیک نوین، نسبیت خاص و کوانتوم پایه",
      descriptionFa: "اتساع زمان، انقباض طول، پدیده فوتوالکتریک، اثر کامپتون و مدل اتمی بور.",
      orderIndex: 4,
      prerequisiteSlugs: ["work-energy", "optics"],
      hallidayRef: "نسبیت و فوتون‌ها — چارچوب مفهومی هالیدی",
      keyFormulasLatex: ["\\gamma = \\frac{1}{\\sqrt{1 - v^2/c^2}}", "E^2 = (pc)^2 + (mc^2)^2", "K_{\\max} = hf - \\phi"],
      difficulty: 5,
      hallidayAlignment: defaultAlignment("روابط انرژی-تکانه نسبیتی و فوتوالکتریک", "برخوردهای نسبیتی با پایستگی چهاربردار تکانه-انرژی", "معادله شرودینگر در چاه پتانسیل بی‌نهایت", ["جبر", "توان و رادیکال"]),
    },

    // --- 10 Chapters of Mathematics for Physics ---
    {
      domainSlug: "math",
      slug: "math-prereqs",
      titleFa: "فصل ۱: پیش‌نیازهای ریاضی و جبر پایه",
      descriptionFa: "چهار عمل اصلی، کسرها و توان‌ها، رادیکال، اتحادها، معادلات درجه دوم، نسبت و لگاریتم.",
      orderIndex: 1,
      prerequisiteSlugs: [],
      hallidayRef: "پیوست ریاضیات پایه",
      keyFormulasLatex: ["x = \\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}", "\\log(ab) = \\log a + \\log b", "a^m \\cdot a^n = a^{m+n}"],
      difficulty: 1,
      hallidayAlignment: defaultAlignment("تسلط بی‌نقص بر ساده‌سازی جبری و لگاریتم", "بسط‌های سریع و کنترل نامساوی‌های فیزیکی", "نامساوی‌های AM-GM در بهینه‌سازی بدون مشتق", ["حساب پایه"]),
    },
    {
      domainSlug: "math",
      slug: "math-functions",
      titleFa: "فصل ۲: توابع و تحلیل نمودارها",
      descriptionFa: "مفهوم تابع، دامنه و برد، توابع خطی، سهمی، مثلثاتی، نمایی، لگاریتمی و توابع معکوس.",
      orderIndex: 2,
      prerequisiteSlugs: ["math-prereqs"],
      hallidayRef: "تحلیل نمودار در فیزیک هالیدی",
      keyFormulasLatex: ["y = ax^2 + bx + c", "y = A e^{-\\lambda t}"],
      difficulty: 1,
      hallidayAlignment: defaultAlignment("خواندن شیب و رفتار حدی نمودارها", "خطی‌سازی داده‌های آزمایشگاهی با لگاریتم‌گیری", "تحلیل کیفی فضای فاز", ["جبر پایه"]),
    },
    {
      domainSlug: "math",
      slug: "math-trig",
      titleFa: "فصل ۳: مثلثات و تقریب زاویه‌های کوچک",
      descriptionFa: "دایره مثلثاتی، اتحادها، معادلات مثلثاتی و تقریب‌های حیاتی $\\sin\\theta\\approx\\theta$.",
      orderIndex: 3,
      prerequisiteSlugs: ["math-functions"],
      hallidayRef: "کاربرد مثلثات در پرتابه و نوسان",
      keyFormulasLatex: ["\\sin^2\\theta + \\cos^2\\theta = 1", "\\sin\\theta \\approx \\theta - \\frac{\\theta^3}{6}", "\\cos\\theta \\approx 1 - \\frac{\\theta^2}{2}"],
      difficulty: 2,
      hallidayAlignment: defaultAlignment("نسبت‌های مثلثاتی در مثلث قائم‌الزاویه", "تقریب درجه دوم کسینوس برای مسائل تعادل و آونگ", "نمایش نمایی مختلط $e^{i\\theta}=\\cos\\theta+i\\sin\\theta$", ["توابع"]),
    },
    {
      domainSlug: "math",
      slug: "math-vectors",
      titleFa: "فصل ۴: بردارها و کاربرد آن در فیزیک",
      descriptionFa: "جمع، تفریق، تجزیه، بردار یکه، ضرب داخلی (کار) و ضرب خارجی (گشتاور و نیروی مغناطیسی).",
      orderIndex: 4,
      prerequisiteSlugs: ["math-trig"],
      hallidayRef: "فصل بردارها — هالیدی",
      keyFormulasLatex: ["\\vec{A}\\cdot\\vec{B} = A_xB_x + A_yB_y + A_zB_z", "(\\vec{A}\\times\\vec{B})_z = A_xB_y - A_yB_x"],
      difficulty: 2,
      hallidayAlignment: defaultAlignment("مؤلفه‌های دکارتی و کاربرد در نیرو و میدان", "ضرب سه‌گانه نرده‌ای و تغییر پایه مختصات", "مشتق بردارهای چرخان", ["مثلثات"]),
    },
    {
      domainSlug: "math",
      slug: "math-analytic-geo",
      titleFa: "فصل ۵: هندسه تحلیلی و مقاطع مخروطی",
      descriptionFa: "دستگاه مختصات، فاصله، معادله خط و دایره، سهمی، بیضی و هندسه فضایی.",
      orderIndex: 5,
      prerequisiteSlugs: ["math-trig"],
      hallidayRef: "هندسه مدارها و مسیر پرتابه",
      keyFormulasLatex: ["\\frac{x^2}{a^2} + \\frac{y^2}{b^2} = 1", "d = \\sqrt{(x_2-x_1)^2 + (y_2-y_1)^2}"],
      difficulty: 2,
      hallidayAlignment: defaultAlignment("معادله سهمی پرتابه و بیضی کپلر", "استفاده از خاصیت کانونی بیضی و سهمی در اپتیک", "هندسه دیفرانسیلی مقدماتی انحنا", ["جبر", "مثلثات"]),
    },
    {
      domainSlug: "math",
      slug: "math-derivatives",
      titleFa: "فصل ۶: حد، پیوستگی و مشتق",
      descriptionFa: "مفهوم شهودی و دقیق مشتق، قواعد مشتق‌گیری، زنجیره‌ای، ضمنی و بهینه‌سازی در فیزیک.",
      orderIndex: 6,
      prerequisiteSlugs: ["math-functions", "math-trig"],
      hallidayRef: "مشتق در سرعت، شتاب و بهینه‌سازی",
      keyFormulasLatex: ["f'(x) = \\lim_{h\\to 0}\\frac{f(x+h)-f(x)}{h}", "v(t) = \\frac{dx}{dt}", "\\frac{dU}{dx} = 0"],
      difficulty: 3,
      hallidayAlignment: defaultAlignment("مشتق توابع چندجمله‌ای، مثلثاتی و نمایی", "مشتق‌گیری ضمنی از قیدهای طول طناب در قرقره", "تغییرات حسابانی و اصل فرما", ["توابع", "مثلثات"]),
    },
    {
      domainSlug: "math",
      slug: "math-integrals",
      titleFa: "فصل ۷: انتگرال و کاربردهای فیزیکی آن",
      descriptionFa: "انتگرال نامعین و معین، تغییر متغیر، جزءبه‌جزء، محاسبه کار متغیر، مرکز جرم و میدان‌ها.",
      orderIndex: 7,
      prerequisiteSlugs: ["math-derivatives"],
      hallidayRef: "انتگرال در کار، مرکز جرم و گاوس",
      keyFormulasLatex: ["\\Delta x = \\int_{t_1}^{t_2} v(t)\\,dt", "W = \\int F(x)\\,dx", "x_{\\text{cm}} = \\frac{1}{M}\\int x\\,dm"],
      difficulty: 4,
      hallidayAlignment: defaultAlignment("انتگرال‌گیری مستقیم و تغییر متغیر", "تقسیم‌بندی دیفرانسیلی هوشمند (پوسته‌های استوانه‌ای و کروی)", "انتگرال‌های خطی و سطحی برداری", ["مشتق"]),
    },
    {
      domainSlug: "math",
      slug: "math-diffeq",
      titleFa: "فصل ۸: معادلات دیفرانسیل در فیزیک",
      descriptionFa: "معادلات مرتبه اول جدایی‌پذیر، مرتبه دوم خطی، نوسانگر هماهنگ، مقاومت هوا و مدار RC/LC.",
      orderIndex: 8,
      prerequisiteSlugs: ["math-integrals"],
      hallidayRef: "حرکت نوسانی و مدارهای گذرا",
      keyFormulasLatex: ["\\frac{dv}{dt} = g - \\frac{b}{m}v", "\\ddot{x} + \\omega^2 x = 0", "L\\frac{d^2 q}{dt^2} + R\\frac{dq}{dt} + \\frac{q}{C} = \\mathcal{E}"],
      difficulty: 5,
      hallidayAlignment: defaultAlignment("مدار RC و معادله نوسانگر ساده", "حل معادلات حرکت تحت نیروی وابسته به سرعت", "معادلات نوسانگر واداشته و تشدید مختلط", ["انتگرال", "نمایی و مثلثات"]),
    },
    {
      domainSlug: "math",
      slug: "math-advanced",
      titleFa: "فصل ۹: ریاضیات پیشرفته المپیاد",
      descriptionFa: "سری تیلور و دوجمله‌ای، تقریب‌ها، اعداد مختلط، ماتریس‌ها، مختصات قطبی و مشتق جزئی.",
      orderIndex: 9,
      prerequisiteSlugs: ["math-diffeq"],
      hallidayRef: "ابزارهای پیشرفته فراتر از هالیدی",
      keyFormulasLatex: ["(1 + x)^n \\approx 1 + nx", "e^{i\\theta} = \\cos\\theta + i\\sin\\theta", "\\vec{a} = (\\ddot{r} - r\\dot{\\theta}^2)\\hat{r} + (r\\ddot{\\theta}+2\\dot{r}\\dot{\\theta})\\hat{\\theta}"],
      difficulty: 6,
      hallidayAlignment: defaultAlignment("بسط دوجمله‌ای برای تقریب نسبیت و گرانش", "استفاده از اعداد مختلط در مدار AC و مختصات قطبی", "جبر خطی، مقادیر ویژه در نوسان‌های کوپل‌شده", ["معادلات دیفرانسیل"]),
    },
    {
      domainSlug: "math",
      slug: "math-applied",
      titleFa: "فصل ۱۰: ریاضیات کاربردی یکپارچه در فیزیک",
      descriptionFa: "نگاشت عملی هر ابزار ریاضی به مسئله واقعی فیزیک از هالیدی تا مرحله دوم المپیاد.",
      orderIndex: 10,
      prerequisiteSlugs: ["math-advanced"],
      hallidayRef: "کارگاه مدلسازی ریاضی فیزیک",
      keyFormulasLatex: ["\\vec{\\tau} = \\vec{r}\\times\\vec{F}", "W = \\vec{F}\\cdot\\vec{d}", "T = 2\\pi\\sqrt{\\frac{L}{g}}"],
      difficulty: 5,
      hallidayAlignment: defaultAlignment("تبدیل توصیف متنی پدیده به مدل ریاضی", "انتخاب کوتاه‌ترین ابزار ریاضی در زمان محدود آزمون", "روش‌های عددی و تحلیل خطای آزمایشگاهی", ["همه فصول ریاضی"]),
    },
  ];

  for (const t of topicsData) {
    const domainId = domainMap.get(t.domainSlug);
    if (!domainId) continue;
    await db
      .insert(curriculumTopics)
      .values({
        domainId,
        slug: t.slug,
        titleFa: t.titleFa,
        descriptionFa: t.descriptionFa,
        orderIndex: t.orderIndex,
        prerequisiteSlugs: t.prerequisiteSlugs,
        hallidayRef: t.hallidayRef,
        hallidayAlignment: t.hallidayAlignment,
        keyFormulasLatex: t.keyFormulasLatex,
        difficulty: t.difficulty,
      })
      .onConflictDoNothing({ target: curriculumTopics.slug });
  }

  const allTopics = await db.select().from(curriculumTopics);
  const topicMap = new Map(allTopics.map((t) => [t.slug, t.id]));

  // 4. Deep 9-section Lessons
  const richLessons: {
    topicSlug: string;
    slug: string;
    titleFa: string;
    difficulty: number;
    stageIndex: number;
    estimatedMinutes: number;
    sections: LessonSections;
  }[] = [
    {
      topicSlug: "kinematics-1d",
      slug: "kinematics-1d-halliday-core",
      titleFa: "حرکت‌شناسی یک‌بعدی: از نمودارها تا مشتق و انتگرال",
      difficulty: 2,
      stageIndex: 1,
      estimatedMinutes: 30,
      sections: {
        intro: "حرکت‌شناسی (Kinematics) زبان هندسی و ریاضی توصیف حرکت بدون پرداختن به علت آن است. در این درس، چارچوب مفهومی کتاب هالیدی را با ابزار حسابان ترکیب می‌کنیم تا هر نمودار و مسئله‌ی حرکتی را با شهود عمیق تحلیل کنید.",
        prerequisites: {
          list: [
            "توانایی محاسبه شیب خط راست و مساحت ذوزنقه/مثلث",
            "آشنایی با مفهوم مشتق اول و دوم توابع چندجمله‌ای",
            "تبدیل یکاهای طول و زمان به SI (متر و ثانیه)",
          ],
          quickCheck: "اگر سرعت از $36\\,\\mathrm{km/h}$ به یکای SI تبدیل شود، مقدار آن چند $\\mathrm{m/s}$ خواهد شد؟ (پاسخ: $10\\,\\mathrm{m/s}$)",
          mathLinkSlug: "math-derivatives",
        },
        conceptual: {
          paragraphs: [
            "سرعت متوسط نشان‌دهنده نسبت جابه‌جایی کل به زمان کل است ($v_{\\text{avg}} = \\Delta x / \\Delta t$)؛ اما تندی متوسط به مسافت پیموده‌شده بستگی دارد. در نقطه تغییر جهت، سرعت لحظه‌ای صفر است اما شتاب لزوماً صفر نیست!",
            "در المپیاد فیزیک، یکی از کلیدی‌ترین تکنیک‌ها نوشتن شتاب به‌صورت $a = v\\frac{dv}{dx}$ است؛ این رابطه زمان $t$ را به‌طور کامل حذف می‌کند و برای مسائلی که نیرو یا شتاب تابعی از مکان $x$ است فوق‌العاده سریع عمل می‌کند.",
          ],
          commonMistakes: [
            "یکی فرض کردن مسافت پیموده‌شده و اندازه جابه‌جایی در حرکات دارای برگشت.",
            "استفاده از فرمول $\\Delta x = v_0 t + \\frac{1}{2}at^2$ در مسائلی که شتاب ثابت نیست!",
            "اشتباه گرفتن علامت منفی شتاب با «کندشونده بودن»؛ کندشونده بودن زمانی رخ می‌دهد که $a$ و $v$ هم‌علامت نباشند ($a\\cdot v < 0$).",
          ],
          goldenTips: [
            "همیشه پیش از محاسبه، طرح کلی نمودار $v-t$ را رسم کنید؛ مساحت زیر آن جابه‌جایی و شیب آن شتاب لحظه‌ای است.",
            "در حرکت با شتاب ثابت، سرعت متوسط در هر بازه برابر میانگین حسابی سرعت ابتدا و انتهای بازه است.",
          ],
        },
        formulasAndProofs: [
          {
            name: "معادله مکان-زمان با شتاب ثابت",
            latex: "x(t) = x_0 + v_0 t + \\frac{1}{2}at^2",
            dimensions: "$[x] = L, \\quad [v_0 t] = (LT^{-1})(T) = L, \\quad [at^2] = (LT^{-2})(T^2) = L$",
            proofSteps: [
              "از تعریف شتاب ثابت $a = \\frac{dv}{dt}$ نسبت به زمان انتگرال می‌گیریم: $v(t) - v_0 = at$.",
              "با جایگذاری در $v(t) = \\frac{dx}{dt}$ داریم: $dx = (v_0 + at)\\,dt$.",
              "انتگرال‌گیری از $0$ تا $t$ می‌دهد: $x(t) - x_0 = v_0 t + \\frac{1}{2}at^2$.",
            ],
          },
          {
            name: "رابطه مستقل از زمان (نسخه عمومی)",
            latex: "v^2 - v_0^2 = 2\\int_{x_0}^{x} a(x')\\,dx'",
            dimensions: "$[v^2] = L^2T^{-2}, \\quad [a\\,dx] = (LT^{-2})(L) = L^2T^{-2}$",
            proofSteps: [
              "قاعده زنجیره‌ای را روی $a = \\frac{dv}{dt}$ اعمال می‌کنیم: $a = \\frac{dv}{dx}\\frac{dx}{dt} = v\\frac{dv}{dx}$.",
              "دو طرف را در $dx$ ضرب می‌کنیم: $v\\,dv = a(x)\\,dx$.",
              "از هر دو طرف انتگرال معین می‌گیریم؛ برای شتاب ثابت، $v^2 - v_0^2 = 2a\\Delta x$ حاصل می‌شود.",
            ],
          },
        ],
        solvedExamples: [
          {
            level: "مثال سطح هالیدی تا مرحله اول",
            title: "شتاب وابسته به مکان",
            statement: "ذره‌ای از حال سکون در مبدأ حرکت می‌کند و شتاب آن تابعی از مکان است: $a(x) = 4 - 2x$ (در دستگاه SI). بیشینه سرعت ذره و بیشینه مکان مثبتی که به آن می‌رسد را بیابید.",
            solutionSteps: [
              "بیشینه سرعت زمانی رخ می‌دهد که شتاب صفر شود: $4 - 2x = 0 \\implies x = 2\\,\\mathrm{m}$.",
              "از رابطه $v\\,dv = a(x)\\,dx$ انتگرال می‌گیریم: $\\frac{1}{2}v^2 = \\int_0^x (4 - 2x')\\,dx' = 4x - x^2$.",
              "در $x=2\\,\\mathrm{m}$ داریم $v^2 = 2(8-4) = 8 \\implies v_{\\max} = 2\\sqrt{2}\\,\\mathrm{m/s}$.",
              "برای بیشینه مکان مثبت، سرعت لحظه‌ای دوباره صفر می‌شود: $4x - x^2 = 0 \\implies x_{\\max} = 4\\,\\mathrm{m}$.",
            ],
            alternativeMethod: "با تشخیص تقارن! چون $a(x) = -2(x-2)$ یک حرکت هماهنگ ساده حول مرکز تعادل $x_0 = 2\\,\\mathrm{m}$ با $\\omega = \\sqrt{2}\\,\\mathrm{rad/s}$ و دامنه $A=2\\,\\mathrm{m}$ است، فوراً $v_{\\max} = A\\omega = 2\\sqrt{2}\\,\\mathrm{m/s}$ و $x_{\\max} = x_0 + A = 4\\,\\mathrm{m}$ به دست می‌آید!",
            answer: "$v_{\\max} = 2\\sqrt{2}\\,\\mathrm{m/s}$ و $x_{\\max} = 4\\,\\mathrm{m}$",
          },
        ],
        stagedExercises: [
          {
            level: 1,
            prompt: "متحرکی از حال سکون با شتاب ثابت $3\\,\\mathrm{m/s^2}$ حرکت می‌کند. پس از $4\\,\\mathrm{s}$ سرعت و جابه‌جایی آن چقدر است؟",
            hint: "از $v = at$ و $x = \\frac{1}{2}at^2$ استفاده کنید.",
            answer: "$v = 12\\,\\mathrm{m/s}, \\quad x = 24\\,\\mathrm{m}$",
          },
          {
            level: 4,
            prompt: "اتومبیلی با سرعت $v_0$ ترمز می‌کند و پس از مسافت $d$ متوقف می‌شود. اگر سرعت اولیه دو برابر شود، مسافت توقف با همان شتاب ثابت چند برابر می‌شود؟",
            hint: "رابطه مستقل از زمان را برای دو حالت بنویسید.",
            answer: "چهار برابر ($4d$).",
          },
        ],
        quizQuestions: [
          {
            question: "در حرکت یک‌بعدی، اگر سرعت ذره‌ای صفر باشد، شتاب آن:",
            options: [
              "لزوماً صفر است",
              "می‌تواند غیرصفر باشد (مانند نقطه اوج پرتابه)",
              "همواره مثبت است",
              "بی‌نهایت است",
            ],
            correctIndex: 1,
            explanation: "شتاب نرخ تغییرات سرعت است، نه مقدار آن؛ در نقطه اوج پرتاب قائم، $v=0$ ولی $a=-g\\neq 0$.",
          },
          {
            question: "مساحت زیر نمودار $a-t$ در بازه زمانی $[t_1, t_2]$ نمایانگر چیست؟",
            options: [
              "جابه‌جایی متحرک",
              "تغییر سرعت متحرک ($\\Delta v$)",
              "سرعت لحظه‌ای",
              "مسافت کل",
            ],
            correctIndex: 1,
            explanation: "طبق تعریف انتگرالی، $\\int_{t_1}^{t_2} a(t)\\,dt = v(t_2) - v(t_1) = \\Delta v$.",
          },
        ],
        summaryAndMindMap: {
          bullets: [
            "شیب $x-t$ ← سرعت، شیب $v-t$ ← شتاب",
            "مساحت $v-t$ ← جابه‌جایی، مساحت $a-t$ ← تغییر سرعت",
            "برای شتاب تابعی از مکان از $v\\,dv = a(x)\\,dx$ استفاده کنید",
          ],
          mindMapNodes: [
            { title: "حرکت یک‌بعدی", children: ["نمودارها (شیب و مساحت)", "شتاب ثابت (۴ معادله)", "حسابان ($dx/dt, dv/dt, v\\,dv/dx$)"] },
          ],
          references: [
            {
              title: "Fundamentals of Physics (Halliday, Resnick & Walker)",
              section: "بخش Motion Along a Straight Line",
              note: "چارچوب مفهومی (شماره صفحه وابسته به ویرایش)",
            },
          ],
        },
        weaknessAnalysis: {
          typicalTraps: [
            "اشتباه گرفتن تندی متوسط با میانگین دو سرعت در حالت‌هایی که بازه زمانی برابر نیست.",
            "اعمال معادلات شتاب ثابت برای توابع $x(t)$ شامل $t^3$.",
          ],
          remedialStrategy: "برای تثبیت، ۳ سؤال نموداری از بانک سؤال و ۱ تمرین کاربرد مشتق در بخش ریاضیات فیزیک حل کنید.",
        },
      },
    },
    {
      topicSlug: "inclined-plane",
      slug: "inclined-plane-olympiad-ladder",
      titleFa: "سطح شیب‌دار، اصطکاک و دستگاه‌های نالخت",
      difficulty: 4,
      stageIndex: 3,
      estimatedMinutes: 35,
      sections: {
        intro: "سطح شیب‌دار یکی از کلاسیک‌ترین آزمایشگاه‌های ذهنی مکانیک در کتاب هالیدی و المپیاد فیزیک ایران است. با یادگیری تجزیه هوشمندانه محورها و مفهوم زاویه اصطکاک، سخت‌ترین مسائل گوه و بلوک را به‌سادگی حل خواهید کرد.",
        prerequisites: {
          list: ["تجزیه بردارها و مثلثات", "رسم صحیح نمودار جسم آزاد (FBD)", "تفاوت اصطکاک ایستایی و جنبشی"],
          quickCheck: "نیروی اصطکاک ایستایی همیشه برابر $\\mu_s N$ نیست، بلکه $f_s \\le \\mu_s N$ است.",
          mathLinkSlug: "math-trig",
        },
        conceptual: {
          paragraphs: [
            "وقتی سطح شیب‌دار ثابت است، محور $x$ را موازی سطح و محور $y$ را عمود بر آن انتخاب می‌کنیم تا شتاب تنها در یک مؤلفه باشد. اما وقتی گوه خودش شتاب افقی دارد، استفاده از دستگاه نالخت یا مؤلفه‌های افقی-قائم در دستگاه لخت کار را بسیار شفاف‌تر می‌کند.",
            "زاویه اصطکاک $\\phi$ با رابطه $\\tan\\phi = \\mu_s$ تعریف می‌شود؛ برآیند نیروی عمودی و اصطکاک ایستایی بیشینه، زاویه $\\phi$ با عمود بر سطح می‌سازد.",
          ],
          commonMistakes: [
            "نوشتن $N = mg$ روی سطح شیب‌دار به جای $N = mg\\cos\\theta$!",
            "فراموش کردن اینکه وقتی بلوک روی سطح ساکن است، $f_s = mg\\sin\\theta$ نه $\\mu_s mg\\cos\\theta$.",
          ],
          goldenTips: [
            "اگر زاویه سطح کمتر از $\\arctan(\\mu_s)$ باشد، بلوک آزاد هرگز خودبه‌خود نمی‌لغزد.",
            "در مسائل گوه بی‌اصطکاک متحرک، تکانه افقی کل سیستم (بلوک + گوه) پایسته است!",
          ],
        },
        formulasAndProofs: [
          {
            name: "شتاب بلوک آزاد روی سطح شیب‌دار",
            latex: "a = g(\\sin\\theta - \\mu_k\\cos\\theta)",
            dimensions: "$[a] = LT^{-2}, \\quad [\\mu_k] = 1$",
            proofSteps: [
              "در راستای عمود بر سطح: $N - mg\\cos\\theta = 0 \\implies N = mg\\cos\\theta$.",
              "در راستای موازی سطح (رو به پایین): $mg\\sin\\theta - f_k = ma$.",
              "با جایگذاری $f_k = \\mu_k N = \\mu_k mg\\cos\\theta$ و حذف جرم $m$ رابطه حاصل می‌شود.",
            ],
          },
        ],
        solvedExamples: [
          {
            level: "سطح المپیاد مرحله اول",
            title: "شتاب افقی گوه برای ساکن ماندن بلوک",
            statement: "بلوکی روی گوه بی‌اصطکاک با زاویه $\\theta$ قرار دارد. گوه را با چه شتاب افقی $A$ برانیم تا بلوک روی آن نلغزد؟",
            solutionSteps: [
              "در دستگاه نالخت همراه گوه، نیروی مجازی $-mA$ به صورت افقی وارد می‌شود.",
              "تعادل در راستای سطح شیب‌دار: $mA\\cos\\theta = mg\\sin\\theta$.",
              "بنابراین $A = g\\tan\\theta$.",
            ],
            alternativeMethod: "در دستگاه لخت زمین، شتاب بلوک کاملاً افقی و برابر $A$ است؛ پس $N\\cos\\theta = mg$ و $N\\sin\\theta = mA$ که با تقسیم آن‌ها $A = g\\tan\\theta$ به دست می‌آید.",
            answer: "$A = g\\tan\\theta$",
          },
        ],
        stagedExercises: [
          {
            level: 2,
            prompt: "ضریب اصطکاک ایستایی بلوک و سطح $\\mu_s = 0.5$ است. اگر زاویه شیب $\\theta = 30^\\circ$ باشد، آیا بلوک می‌لغزد؟",
            hint: "$\\tan 30^\\circ \\approx 0.577$ را با $\\mu_s = 0.5$ مقایسه کنید.",
            answer: "بله، چون $\\tan 30^\\circ > \\mu_s$ بلوک شروع به لغزش می‌کند.",
          },
        ],
        quizQuestions: [
          {
            question: "کمینه نیروی لازم برای کشیدن بلوک با ضریب اصطکاک $\\mu$ روی سطح افقی در چه زاویه‌ای نسبت به افق اعمال می‌شود؟",
            options: ["$0^\\circ$", "$\\arctan(\\mu)$", "$45^\\circ$", "$90^\\circ$"],
            correctIndex: 1,
            explanation: "با بهینه‌سازی $F(\\alpha) = \\frac{\\mu mg}{\\cos\\alpha + \\mu\\sin\\alpha}$، بیشینه مخرج در $\\tan\\alpha = \\mu$ رخ می‌دهد.",
          },
        ],
        summaryAndMindMap: {
          bullets: ["انتخاب صحیح محورها", "تفکیک اصطکاک ایستایی و جنبشی", "بررسی پایستگی تکانه افقی در گوه آزاد"],
          mindMapNodes: [{ title: "سطح شیب‌دار", children: ["زاویه اصطکاک", "شتاب لغزش", "گوه متحرک"] }],
          references: [{ title: "Fundamentals of Physics (Halliday, Resnick & Walker)", section: "بخش Force and Motion", note: "مرجع پایه مفاهیم اصطکاک" }],
        },
        weaknessAnalysis: {
          typicalTraps: ["استفاده از مقدار بیشینه اصطکاک ایستایی در حالت سکون زیر آستانه."],
          remedialStrategy: "۵ مسئله از سطح شیب‌دار در آزمایشگاه مجازی شبیه‌سازی کرده و تغییر نیروها را مشاهده کنید.",
        },
      },
    },
    {
      topicSlug: "math-derivatives",
      slug: "math-derivatives-physics-bridge",
      titleFa: "مشتق از صفر تا کاربرد در سرعت، شتاب و بهینه‌سازی فیزیک",
      difficulty: 3,
      stageIndex: 2,
      estimatedMinutes: 30,
      sections: {
        intro: "مشتق در ریاضیات شیب خط مماس است، اما در فیزیک قلب تپنده‌ی تغییرات لحظه‌ای! در این درس از تعریف حد شروع کرده و مستقیم به کاربرد آن در سرعت، شتاب، جریان الکتریکی و یافتن بیشینه و کمینه‌های فیزیکی می‌رسیم.",
        prerequisites: {
          list: ["مفهوم تابع و شیب خط", "آشنایی مقدماتی با حد"],
          quickCheck: "مشتق تابع ثابت صفر است؛ یعنی اگر مکان ثابت بماند، سرعت لحظه‌ای صفر است.",
        },
        conceptual: {
          paragraphs: [
            "سرعت متوسط در بازه کوچک $\\Delta t$ برابر $\\frac{\\Delta x}{\\Delta t}$ است. هرچه $\\Delta t \\to 0$، این نسبت به مقدار لحظه‌ای یا همان مشتق $\\frac{dx}{dt}$ همگرا می‌شود.",
            "قضیه طلایی بهینه‌سازی در فیزیک: هر کمیتی که نسبت به یک متغیر بیشینه یا کمینه شود، مشتق آن در نقطه بحرانی صفر است (مانند یافتن زاویه بهینه برد پرتابه یا مقاومت بار برای بیشینه توان خروجی باتری).",
          ],
          commonMistakes: ["فراموش کردن قاعده زنجیره‌ای هنگام مشتق‌گیری از $\\sin(\\omega t)$ و ننوشتن ضریب $\\omega$."],
          goldenTips: ["اگر هدف بیشینه کردن $\\sqrt{f(x)}$ باشد، کافی است خود $f(x)$ را بیشینه کنید؛ مشتق‌گیری بسیار ساده‌تر می‌شود!"],
        },
        formulasAndProofs: [
          {
            name: "تعریف مشتق و قاعده توان",
            latex: "\\frac{d}{dt}(t^n) = n t^{n-1}",
            dimensions: "$\\left[\\frac{dx}{dt}\\right] = \\frac{[x]}{[t]}$",
            proofSteps: ["بسط دوجمله‌ای $(t+h)^n = t^n + nt^{n-1}h + O(h^2)$ را در تعریف حد جایگذاری و بر $h$ تقسیم کنید."],
          },
        ],
        solvedExamples: [
          {
            level: "کاربرد واقعی فیزیک (مدار)",
            title: "بیشینه توان انتقال‌شده به مقاومت بار",
            statement: "باتری با نیروی محرکه $\\mathcal{E}$ و مقاومت داخلی $r$ به مقاومت خارجی $R$ متصل است. مقدار $R$ را طوری بیابید که توان مصرفی در آن بیشینه شود.",
            solutionSteps: [
              "توان مصرفی در بار: $P(R) = I^2 R = \\frac{\\mathcal{E}^2 R}{(R+r)^2}$.",
              "مشتق نسبت به $R$ و مساوی صفر قرار دادن: $\\frac{dP}{dR} = \\mathcal{E}^2\\frac{(R+r)^2 - 2R(R+r)}{(R+r)^4} = 0$.",
              "صورت کسر صفر می‌شود: $r - R = 0 \\implies R = r$.",
            ],
            alternativeMethod: "با نامساوی حسابی-هندسی (AM-GM): $R + r \\ge 2\\sqrt{Rr}$، بنابراین $\\frac{R}{(R+r)^2} \\le \\frac{1}{4r}$ و تساوی در $R=r$ رخ می‌دهد.",
            answer: "$R = r$ و توان بیشینه $P_{\\max} = \\frac{\\mathcal{E}^2}{4r}$",
          },
        ],
        stagedExercises: [
          {
            level: 2,
            prompt: "اگر مکان ذره‌ای $x(t) = 2t^3 - 6t$ باشد، در چه لحظه مثبتی ذره تغییر جهت می‌دهد؟",
            hint: "سرعت $v(t) = dx/dt$ را مساوی صفر قرار دهید.",
            answer: "$t = 1\\,\\mathrm{s}$",
          },
        ],
        quizQuestions: [
          {
            question: "مشتق بار الکتریکی نسبت به زمان ($dq/dt$) چه کمیتی را می‌سازد؟",
            options: ["پتانسیل الکتریکی", "شدت جریان الکتریکی ($I$)", "ظرفیت خازن", "میدان الکتریکی"],
            correctIndex: 1,
            explanation: "نرخ عبور بار الکتریکی از سطح مقطع رسانا برابر شدت جریان لحظه‌ای است.",
          },
        ],
        summaryAndMindMap: {
          bullets: ["مشتق = نرخ تغییرات لحظه‌ای", "بهینه‌سازی با صفر کردن مشتق اول", "قاعده زنجیره‌ای در نوسان و امواج حیاتی است"],
          mindMapNodes: [{ title: "مشتق در فیزیک", children: ["سرعت و شتاب", "جریان $dq/dt$", "نیرو $-dU/dx$", "بهینه‌سازی"] }],
          references: [{ title: "آکادمی ریاضیات فیزیک — فصل ۶", section: "کاربرد مشتق در هالیدی و المپیاد", note: "منبع داخلی تدوین‌شده" }],
        },
        weaknessAnalysis: {
          typicalTraps: ["استفاده نکردن از تغییر علامت مشتق برای تفکیک بیشینه از کمینه."],
          remedialStrategy: "پس از تسلط بر این درس، به سراغ درس کاربرد انتگرال و سپس حرکت نوسانی بروید.",
        },
      },
    },
    {
      topicSlug: "dc-circuits",
      slug: "dc-circuits-kirchhoff-symmetry",
      titleFa: "مدارهای الکتریکی، قوانین کیرشهف و تکنیک‌های تقارن",
      difficulty: 4,
      stageIndex: 3,
      estimatedMinutes: 35,
      sections: {
        intro: "قوانین کیرشهف نتیجه مستقیم دو قانون بنیادین طبیعت هستند: پایستگی بار الکتریکی (KCL) و پایستگی انرژی (KVL). در این درس علاوه بر روش‌های استاندارد هالیدی، تقارن‌های المپیادی مدارهای پیچیده را نیز می‌آموزیم.",
        prerequisites: {
          list: ["قانون اهم و ترکیب سری/موازی", "حل دستگاه دو یا سه معادله خطی"],
          quickCheck: "جمع جبری جریان‌های ورودی به هر گره در حالت پایا برابر صفر است.",
        },
        conceptual: {
          paragraphs: [
            "در یک مدار دارای تقارن بازتابی عمود بر خط اتصال دو پایانه، نقاط متقارن هم‌پتانسیل هستند؛ بنابراین می‌توان آن‌ها را به هم متصل کرد یا مقاومت بین آن‌ها را حذف نمود!",
          ],
          commonMistakes: ["اعمال قانون حلقه با علامت اشتباه هنگام عبور از باتری در جهت منفی به مثبت یا بالعکس."],
          goldenTips: ["همیشه پیش از تشکیل دستگاه معادلات کیرشهف، به دنبال تقارن و پل وتستون متوازن بگردید."],
        },
        formulasAndProofs: [
          {
            name: "مقاومت معادل دو مقاومت موازی",
            latex: "R_{\\text{eq}} = \\frac{R_1 R_2}{R_1 + R_2}",
            dimensions: "$[R] = \\Omega$",
            proofSteps: ["در اتصال موازی ولتاژ دو شاخه برابر است: $I = I_1 + I_2 = V/R_1 + V/R_2 = V/R_{\\text{eq}}$."],
          },
        ],
        solvedExamples: [
          {
            level: "سطح مرحله اول المپیاد",
            title: "مقاومت معادل مکعب سیمی",
            statement: "دوازده مقاومت همسان $R$ روی یال‌های یک مکعب قرار دارند. مقاومت معادل بین دو رأس کاملاً روبه‌رو (قطر فضایی) را بیابید.",
            solutionSteps: [
              "با تقارن، جریان ورودی $I$ بین ۳ یال مجاور رأس ورودی مساوی تقسیم می‌شود ($I/3$).",
              "سپس هر جریان در لایه میانی بین ۲ یال تقسیم می‌شود ($I/6$).",
              "در انتها ۳ جریان $I/3$ به رأس خروجی می‌رسند.",
              "ولتاژ کل: $V = \\frac{I}{3}R + \\frac{I}{6}R + \\frac{I}{3}R = \\frac{5}{6}IR \\implies R_{\\text{eq}} = \\frac{5}{6}R$.",
            ],
            alternativeMethod: "گره‌های هم‌فاصله از ورودی هم‌پتانسیل‌اند؛ با به‌هم‌وصل کردن آن‌ها مدار به سریِ $(R/3) + (R/6) + (R/3) = \\frac{5}{6}R$ تبدیل می‌شود.",
            answer: "$R_{\\text{eq}} = \\frac{5}{6}R$",
          },
        ],
        stagedExercises: [
          { level: 3, prompt: "اگر دو مقاومت $6\\,\\Omega$ و $12\\,\\Omega$ موازی شوند، مقاومت معادل و نسبت جریان‌های آن‌ها چیست؟", hint: "جریان معکوس مقاومت تقسیم می‌شود.", answer: "$R_{\\text{eq}} = 4\\,\\Omega$، نسبت جریان ۲ به ۱." },
        ],
        quizQuestions: [
          {
            question: "قانون حلقه کیرشهف (KVL) تجلی کدام قانون پایستگی فیزیک است؟",
            options: ["پایستگی جرم", "پایستگی تکانه", "پایستگی انرژی", "پایستگی بار"],
            correctIndex: 2,
            explanation: "در میدان الکترواستاتیک پایستار، کار کل در یک مسیر بسته صفر است که بیانگر پایستگی انرژی است.",
          },
        ],
        summaryAndMindMap: {
          bullets: ["KCL ← پایستگی بار", "KVL ← پایستگی انرژی", "تقارن هم‌پتانسیل میان‌بر المپیادی"],
          mindMapNodes: [{ title: "مدارهای DC", children: ["اهم", "KCL/KVL", "پل وتستون", "تقارن مکعبی"] }],
          references: [{ title: "Fundamentals of Physics (Halliday, Resnick & Walker)", section: "بخش Circuits", note: "مرجع پایه‌ای قوانین کیرشهف" }],
        },
        weaknessAnalysis: {
          typicalTraps: ["تشخیص اشتباه گره‌های هم‌پتانسیل در مدارهای سه‌بعدی."],
          remedialStrategy: "مدارهای ساده را در آزمایشگاه مجازی بسازید و جریان هر شاخه را تست کنید.",
        },
      },
    },
    {
      topicSlug: "shm-oscillations",
      slug: "shm-oscillations-energy-method",
      titleFa: "حرکت هماهنگ ساده و روش انرژی برای یافتن دوره تناوب",
      difficulty: 4,
      stageIndex: 4,
      estimatedMinutes: 30,
      sections: {
        intro: "بیشتر سیستم‌های فیزیکی در نزدیکی تعادل پایدار رفتار هماهنگ ساده دارند. روش مشتق‌گیری از انرژی کل یکی از زیباترین و سریع‌ترین تکنیک‌های المپیاد فیزیک است.",
        prerequisites: {
          list: ["انرژی جنبشی و پتانسیل", "تقریب زاویه‌های کوچک", "مشتق‌گیری زنجیره‌ای"],
          quickCheck: "اگر $E = \\frac{1}{2}m\\dot{x}^2 + \\frac{1}{2}kx^2$ ثابت باشد، $\\frac{dE}{dt} = 0$ می‌دهد $\\ddot{x} + \\frac{k}{m}x = 0$.",
        },
        conceptual: {
          paragraphs: [
            "به جای کشیدن نیروها و محاسبات طولانی گشتاور در آونگ‌های مرکب، کافی است انرژی کل را بنویسید و یک بار نسبت به زمان مشتق بگیرید!",
          ],
          commonMistakes: ["فراموش کردن عبارت $m\\dot{x}\\ddot{x}$ هنگام مشتق‌گیری زنجیره‌ای از $\\frac{1}{2}m\\dot{x}^2$."],
          goldenTips: ["اگر بتوانید انرژی را به شکل $E = \\frac{1}{2}A_{\\text{eff}}\\dot{q}^2 + \\frac{1}{2}B_{\\text{eff}}q^2$ بنویسید، فوراً $\\omega = \\sqrt{B_{\\text{eff}}/A_{\\text{eff}}}$ است!"],
        },
        formulasAndProofs: [
          {
            name: "دوره تناوب آونگ فیزیکی",
            latex: "T = 2\\pi\\sqrt{\\frac{I}{mgd}}",
            dimensions: "$[I]=ML^2, [mgd]=ML^2T^{-2} \\implies [\\sqrt{I/mgd}] = T$",
            proofSteps: ["نوشتن $E = \\frac{1}{2}I\\dot{\\theta}^2 + mgd(1-\\cos\\theta)$ و استفاده از تقریب $1-\\cos\\theta \\approx \\frac{\\theta^2}{2}$ و مشتق‌گیری."],
          },
        ],
        solvedExamples: [
          {
            level: "سطح مرحله دوم المپیاد",
            title: "آونگ میله‌ای همگن",
            statement: "دوره تناوب نوسان‌های کوچک یک میله همگن به طول $L$ حول یکی از انتهاهایش چقدر است؟",
            solutionSteps: [
              "لختی دورانی حول انتها: $I = \\frac{1}{3}mL^2$.",
              "فاصله محور تا مرکز جرم: $d = \\frac{L}{2}$.",
              "جایگذاری: $T = 2\\pi\\sqrt{\\frac{mL^2/3}{mgL/2}} = 2\\pi\\sqrt{\\frac{2L}{3g}}$.",
            ],
            alternativeMethod: "طول معادل آونگ ساده $L_{\\text{eff}} = \\frac{I}{md} = \\frac{2}{3}L$.",
            answer: "$T = 2\\pi\\sqrt{\\frac{2L}{3g}}$",
          },
        ],
        stagedExercises: [
          { level: 3, prompt: "اگر طول یک آونگ ساده ۴ برابر شود، دوره تناوب آن چند برابر می‌شود؟", hint: "$T \\propto \\sqrt{L}$", answer: "۲ برابر." },
        ],
        quizQuestions: [
          {
            question: "در حرکت هماهنگ ساده، بیشینه شتاب در کدام نقطه رخ می‌دهد؟",
            options: ["مرکز نوسان ($x=0$)", "نقاط بازگشت ($x = \\pm A$)", "نصف دامنه ($x = A/2$)", "همه نقاط برابر است"],
            correctIndex: 1,
            explanation: "$a = -\\omega^2 x$ پس بیشینه بزرگی شتاب در $|x|=A$ برابر $A\\omega^2$ است.",
          },
        ],
        summaryAndMindMap: {
          bullets: ["روش انرژی بسیار سریع‌تر از معادلات نیرویی است", "همیشه لختی دورانی حول محور دوران واقعی محاسبه شود"],
          mindMapNodes: [{ title: "نوسان (SHM)", children: ["جرم و فنر", "آونگ ساده و فیزیکی", "روش انرژی"] }],
          references: [{ title: "Fundamentals of Physics (Halliday, Resnick & Walker)", section: "بخش Oscillations", note: "مرجع پایه مفاهیم نوسان" }],
        },
        weaknessAnalysis: {
          typicalTraps: ["استفاده از $I_{\\text{cm}}$ به جای لختی حول محور دوران در فرمول آونگ فیزیکی."],
          remedialStrategy: "تمرین‌های نوسان را همراه با شبیه‌ساز آونگ در آزمایشگاه مجازی مقایسه کنید.",
        },
      },
    },
  ];

  for (const les of richLessons) {
    const topicId = topicMap.get(les.topicSlug);
    if (!topicId) continue;
    await db
      .insert(lessons)
      .values({
        topicId,
        slug: les.slug,
        titleFa: les.titleFa,
        difficulty: les.difficulty,
        stageIndex: les.stageIndex,
        estimatedMinutes: les.estimatedMinutes,
        sections: les.sections,
        isAiGenerated: false,
      })
      .onConflictDoNothing({ target: lessons.slug });
  }

  // 5. Scientifically Validated Questions (all 7 levels & 9 types)
  const seedQuestions = [
    {
      topicSlug: "kinematics-1d",
      questionType: "mcq",
      difficulty: 1,
      isHallidayInspired: true,
      stemFa: "خودرویی از حال سکون با شتاب ثابت $a = 4\\,\\mathrm{m/s^2}$ به مدت $t = 5\\,\\mathrm{s}$ حرکت می‌کند. سرعت نهایی آن چند متر بر ثانیه است؟",
      formulaHintLatex: "v = v_0 + at",
      options: [
        { key: "الف", text: "$10\\,\\mathrm{m/s}$" },
        { key: "ب", text: "$20\\,\\mathrm{m/s}$" },
        { key: "ج", text: "$25\\,\\mathrm{m/s}$" },
        { key: "د", text: "$50\\,\\mathrm{m/s}$" },
      ],
      correctOption: "ب",
      numericalAnswer: "20",
      numericalUnit: "m/s",
      solutionSteps: [
        { step: "قرار دادن $v_0 = 0$ در معادله سرعت-زمان:", math: "v = 0 + (4)(5) = 20\\,\\mathrm{m/s}" },
      ],
      alternativeMethodFa: "مساحت زیر نمودار افقی شتاب-زمان ($4 \\times 5 = 20$) تغییر سرعت است.",
      formulasUsed: ["v = v_0 + at"],
      keyTipsFa: "واحد شتاب ضرب در زمان دقیقاً واحد سرعت می‌دهد.",
      fingerprint: "seed-q-kin1d-1",
      sourceRef: "پایگاه سؤال هالیدی-الهام",
    },
    {
      topicSlug: "kinematics-2d",
      questionType: "mcq",
      difficulty: 3,
      isHallidayInspired: true,
      stemFa: "گلوله‌ای با سرعت $20\\,\\mathrm{m/s}$ و زاویه $30^\\circ$ نسبت به افق پرتاب می‌شود ($g=10\\,\\mathrm{m/s^2}$). بیشینه ارتفاع آن چند متر است؟",
      formulaHintLatex: "H_{\\max} = \\frac{v_0^2 \\sin^2\\theta}{2g}",
      options: [
        { key: "الف", text: "$5\\,\\mathrm{m}$" },
        { key: "ب", text: "$10\\,\\mathrm{m}$" },
        { key: "ج", text: "$15\\,\\mathrm{m}$" },
        { key: "د", text: "$20\\,\\mathrm{m}$" },
      ],
      correctOption: "الف",
      numericalAnswer: "5",
      numericalUnit: "m",
      solutionSteps: [
        { step: "محاسبه مؤلفه قائم سرعت اولیه:", math: "v_{0y} = 20\\sin 30^\\circ = 10\\,\\mathrm{m/s}" },
        { step: "اعمال فرمول بیشینه ارتفاع:", math: "H_{\\max} = \\frac{10^2}{2(10)} = 5\\,\\mathrm{m}" },
      ],
      alternativeMethodFa: "زمان رسیدن به اوج $t=1\\,\\mathrm{s}$ است، پس $H = \\bar{v}_y \\cdot t = 5 \\times 1 = 5\\,\\mathrm{m}$.",
      formulasUsed: ["v_{0y}=v_0\\sin\\theta", "H_{\\max}=v_{0y}^2/(2g)"],
      keyTipsFa: "دقت کنید زاویه $30^\\circ$ است پس $\\sin 30^\\circ = 0.5$.",
      fingerprint: "seed-q-kin2d-1",
      sourceRef: "پایگاه سؤال مرحله اول",
    },
    {
      topicSlug: "inclined-plane",
      questionType: "computational",
      difficulty: 4,
      isHallidayInspired: true,
      stemFa: "بلوکی به جرم $m = 4\\,\\mathrm{kg}$ روی سطح شیب‌داری با زاویه $30^\\circ$ و ضریب اصطکاک جنبشی $\\mu_k = 0.2$ رو به پایین می‌لغزد. با فرض $g=10\\,\\mathrm{m/s^2}$ و $\\sqrt{3}\\approx 1.73$، شتاب آن چند $\\mathrm{m/s^2}$ است؟",
      formulaHintLatex: "a = g(\\sin\\theta - \\mu_k\\cos\\theta)",
      options: null,
      correctOption: null,
      numericalAnswer: "3.27",
      numericalUnit: "m/s^2",
      solutionSteps: [
        { step: "رابطه شتاب:", math: "a = 10(0.5 - 0.2 \\times 0.866) = 10(0.3268) \\approx 3.27\\,\\mathrm{m/s^2}" },
      ],
      alternativeMethodFa: "قضیه کار و انرژی برای جابه‌جایی $1\\,\\mathrm{m}$.",
      formulasUsed: ["a = g(\\sin\\theta - \\mu_k\\cos\\theta)"],
      keyTipsFa: "شتاب مستقل از جرم بلوک است.",
      fingerprint: "seed-q-incline-1",
      sourceRef: "پایگاه سؤال هالیدی-الهام",
    },
    {
      topicSlug: "work-energy",
      questionType: "conceptual",
      difficulty: 2,
      isHallidayInspired: true,
      stemFa: "اگر کار نیروی اصطکاک روی یک سیستم مثبت باشد، کدام گزینه درست است؟",
      formulaHintLatex: "W_f = \\int \\vec{f}\\cdot d\\vec{r}",
      options: [
        { key: "الف", text: "کار اصطکاک همیشه منفی است." },
        { key: "ب", text: "امکان دارد نیروی اصطکاک در جهت جابه‌جایی ذره عمل کرده و انرژی جنبشی آن را افزایش دهد (مثل جعبه روی کف کامیون شتابدار)." },
        { key: "ج", text: "قانون پایستگی انرژی نقض می‌شود." },
        { key: "د", text: "نیروی عمودی تکیه‌گاه صفر است." },
      ],
      correctOption: "ب",
      numericalAnswer: null,
      numericalUnit: null,
      solutionSteps: [
        { step: "بررسی مثال نقض:", math: "\\vec{f}_s \\parallel \\Delta\\vec{r} \\implies W_f > 0", note: "اصطکاک ایستایی می‌تواند عامل شتاب‌گیری جسم باشد." },
      ],
      alternativeMethodFa: "توصیه می‌شود دو جسم متصل را بررسی کنید؛ مجموع کار اصطکاک داخلی منفی است ولی کار آن روی تک‌جسم می‌تواند مثبت باشد!",
      formulasUsed: ["W = \\vec{F}\\cdot\\Delta\\vec{r}"],
      keyTipsFa: "تله مفهومی بسیار رایج در مرحله اول المپیاد!",
      fingerprint: "seed-q-work-1",
      sourceRef: "المپیاد مفهومی",
    },
    {
      topicSlug: "rotational-dynamics",
      questionType: "proof",
      difficulty: 6,
      isHallidayInspired: false,
      stemFa: "اثبات کنید هنگامی که یک استوانه توپُر همگن بدون لغزش از بالای سطح شیب‌دار با زاویه $\\theta$ پایین می‌آید، شتاب مرکز جرم آن برابر $a = \\frac{2}{3}g\\sin\\theta$ است و مستقل از جرم و شعاع می‌باشد.",
      formulaHintLatex: "a = \\frac{g\\sin\\theta}{1 + I_{\\text{cm}}/(mR^2)}",
      options: null,
      correctOption: null,
      numericalAnswer: null,
      numericalUnit: null,
      solutionSteps: [
        { step: "معادله حرکت انتقالی:", math: "mg\\sin\\theta - f_s = ma" },
        { step: "معادله حرکت دورانی حول مرکز جرم:", math: "f_s R = I_{\\text{cm}}\\alpha = \\left(\\frac{1}{2}mR^2\\right)\\left(\\frac{a}{R}\\right) \\implies f_s = \\frac{1}{2}ma" },
        { step: "ترکیب دو معادله:", math: "mg\\sin\\theta = \\frac{3}{2}ma \\implies a = \\frac{2}{3}g\\sin\\theta" },
      ],
      alternativeMethodFa: "پایستگی انرژی مکانیکی: $mgh = \\frac{1}{2}mv^2 + \\frac{1}{2}I_{\\text{cm}}(v/R)^2 = \\frac{3}{4}mv^2$ و سپس مشتق‌گیری نسبت به زمان یا مقایسه با $v^2 = 2ad$!",
      formulasUsed: ["\\sum F=ma", "\\tau=I\\alpha", "a=R\\alpha"],
      keyTipsFa: "شرط عدم لغزش مستلزم $\\mu_s \\ge \\frac{1}{3}\\tan\\theta$ است.",
      fingerprint: "seed-q-rot-proof-1",
      sourceRef: "تمرین ویژه المپیاد مرحله دوم",
    },
    {
      topicSlug: "shm-oscillations",
      questionType: "analytical",
      difficulty: 5,
      isHallidayInspired: false,
      stemFa: "یک آونگ ساده به طول $L = 1\\,\\mathrm{m}$ در محیطی با $g = 10\\,\\mathrm{m/s^2}$ قرار دارد. اگر این آونگ درون آسانسوری با شتاب رو به بالای $a = 2.5\\,\\mathrm{m/s^2}$ نوسان کند، بسامد زاویه‌ای آن چند $\\mathrm{rad/s}$ می‌شود؟",
      formulaHintLatex: "g_{\\text{eff}} = g + a, \\quad \\omega = \\sqrt{\\frac{g_{\\text{eff}}}{L}}",
      options: [
        { key: "الف", text: "$\\sqrt{7.5}$" },
        { key: "ب", text: "$\\sqrt{10}$" },
        { key: "ج", text: "$\\sqrt{12.5}$" },
        { key: "د", text: "$5$" },
      ],
      correctOption: "ج",
      numericalAnswer: "3.54",
      numericalUnit: "rad/s",
      solutionSteps: [
        { step: "محاسبه شتاب گرانش مؤثر در دستگاه آسانسور:", math: "g_{\\text{eff}} = 10 + 2.5 = 12.5\\,\\mathrm{m/s^2}" },
        { step: "بسامد زاویه‌ای نوسان:", math: "\\omega = \\sqrt{\\frac{12.5}{1}} = \\sqrt{12.5} \\approx 3.54\\,\\mathrm{rad/s}" },
      ],
      alternativeMethodFa: "هم‌ارزی اینشتین: آسانسور با شتاب رو به بالا دقیقاً معادل افزایش میدان گرانشی است.",
      formulasUsed: ["g_{\\text{eff}}=g+a", "\\omega=\\sqrt{g_{\\text{eff}}/L}"],
      keyTipsFa: "در سقوط آزاد ($a=-g$)، $g_{\\text{eff}}=0$ شده و آونگ اصلاً نوسان نمی‌کند.",
      fingerprint: "seed-q-shm-elev-1",
      sourceRef: "مسئله تحلیلی المپیاد",
    },
    {
      topicSlug: "dc-circuits",
      questionType: "multistep",
      difficulty: 5,
      isHallidayInspired: false,
      stemFa: "دو مقاومت $6\\,\\Omega$ و $3\\,\\Omega$ به صورت موازی بسته شده و سپس با مقاومت $4\\,\\Omega$ به صورت سری به باتری $18\\,\\mathrm{V}$ متصل می‌شوند. جریان عبوری از مقاومت $3\\,\\Omega$ چند آمپر است؟",
      formulaHintLatex: "R_{\\text{eq}} = \\frac{R_1R_2}{R_1+R_2} + R_3",
      options: [
        { key: "الف", text: "$1\\,\\mathrm{A}$" },
        { key: "ب", text: "$2\\,\\mathrm{A}$" },
        { key: "ج", text: "$3\\,\\mathrm{A}$" },
        { key: "د", text: "$4\\,\\mathrm{A}$" },
      ],
      correctOption: "ب",
      numericalAnswer: "2",
      numericalUnit: "A",
      solutionSteps: [
        { step: "مقاومت معادل بخش موازی:", math: "R_p = \\frac{6\\times 3}{6+3} = 2\\,\\Omega" },
        { step: "مقاومت کل و جریان کل:", math: "R_{\\text{tot}} = 2+4=6\\,\\Omega \\implies I_{\\text{tot}} = \\frac{18}{6} = 3\\,\\mathrm{A}" },
        { step: "تقسیم جریان در بخش موازی:", math: "I_{3\\Omega} = 3\\times \\frac{6}{6+3} = 2\\,\\mathrm{A}" },
      ],
      alternativeMethodFa: "ولتاژ دو سر بخش موازی $3\\times 2 = 6\\,\\mathrm{V}$ است، پس جریان $3\\,\\Omega$ برابر $6/3 = 2\\,\\mathrm{A}$.",
      formulasUsed: ["V=IR", "R_p = R_1R_2/(R_1+R_2)"],
      keyTipsFa: "جریان کل مدار $3\\,\\mathrm{A}$ است؛ در تله انتخاب گزینه ۳ نیفتید!",
      fingerprint: "seed-q-dc-multi-1",
      sourceRef: "مسئله چندمرحله‌ای مدار",
    },
    {
      topicSlug: "gravitation",
      questionType: "creative",
      difficulty: 7,
      isHallidayInspired: false,
      stemFa: "تونلی مستقیم و بی‌اصطکاک از میان مرکز زمین همگن با شعاع $R$ حفر می‌کنیم و سنگی را از سطح زمین رها می‌کنیم. نشان دهید حرکت سنگ هماهنگ ساده است و دوره تناوب کل رفت‌وبرگشت آن مستقل از زاویه حفر تونل (حتی برای تونل وتری!) برابر $T = 2\\pi\\sqrt{R/g}$ می‌باشد.",
      formulaHintLatex: "F(r) = -\\frac{GMm}{R^3}r",
      options: null,
      correctOption: null,
      numericalAnswer: null,
      numericalUnit: null,
      solutionSteps: [
        { step: "قضیه پوسته کروی گاوس برای گرانش:", math: "M_{\\text{enc}}(r) = M\\frac{r^3}{R^3} \\implies g(r) = g\\frac{r}{R}" },
        { step: "مؤلفه نیرو در راستای تونل وتری به فاصله عمودی $d$ از مرکز:", math: "F_x = -m g\\frac{r}{R}\\cdot\\frac{x}{r} = -\\frac{mg}{R}x" },
        { step: "معادله حرکت هماهنگ ساده:", math: "\\ddot{x} + \\frac{g}{R}x = 0 \\implies T = 2\\pi\\sqrt{\\frac{R}{g}} \\approx 84.5\\,\\mathrm{min}" },
      ],
      alternativeMethodFa: "همین دوره تناوب دقیقاً برابر دوره تناوب ماهواره‌ای است که مماس بر سطح زمین می‌چرخد ($v = \\sqrt{gR}$).",
      formulasUsed: ["g(r)=gr/R", "T=2\\pi\\sqrt{R/g}"],
      keyTipsFa: "این مسئله شاهکار کلاسیک المپیاد فیزیک است — $r$ در تصویر مؤلفه به‌طرزی معجزه‌آسا حذف می‌شود!",
      fingerprint: "seed-q-grav-creative-1",
      sourceRef: "مسئله خلاقانه سطح دوم المپیاد",
    },
    {
      topicSlug: "math-integrals",
      questionType: "hybrid",
      difficulty: 4,
      isHallidayInspired: true,
      stemFa: "چگالی خطی جرم میله‌ای به طول $L = 2\\,\\mathrm{m}$ با رابطه $\\lambda(x) = 3x^2\\,\\mathrm{kg/m}$ تغییر می‌کند ($0\\le x\\le 2$). مرکز جرم میله از مبدأ در چه فاصله‌ای قرار دارد؟",
      formulaHintLatex: "x_{\\text{cm}} = \\frac{\\int_0^L x\\lambda(x)\\,dx}{\\int_0^L \\lambda(x)\\,dx}",
      options: [
        { key: "الف", text: "$1.0\\,\\mathrm{m}$" },
        { key: "ب", text: "$1.2\\,\\mathrm{m}$" },
        { key: "ج", text: "$1.5\\,\\mathrm{m}$" },
        { key: "د", text: "$1.6\\,\\mathrm{m}$" },
      ],
      correctOption: "ج",
      numericalAnswer: "1.5",
      numericalUnit: "m",
      solutionSteps: [
        { step: "جرم کل:", math: "M = \\int_0^2 3x^2\\,dx = [x^3]_0^2 = 8\\,\\mathrm{kg}" },
        { step: "انتگرال گشتاور اول جرم:", math: "\\int_0^2 3x^3\\,dx = \\left[\\frac{3}{4}x^4\\right]_0^2 = 12\\,\\mathrm{kg\\cdot m}" },
        { step: "محاسبه مرکز جرم:", math: "x_{\\text{cm}} = \\frac{12}{8} = 1.5\\,\\mathrm{m}" },
      ],
      alternativeMethodFa: "برای $\\lambda \\propto x^n$ همواره $x_{\\text{cm}} = \\frac{n+1}{n+2}L = \\frac{3}{4}(2) = 1.5\\,\\mathrm{m}$.",
      formulasUsed: ["x_{\\text{cm}} = \\frac{\\int x\\,dm}{\\int dm}"],
      keyTipsFa: "به‌خاطر چگالی بیشتر در انتهای میله، مرکز جرم به سمت $x=2$ متمایل می‌شود.",
      fingerprint: "seed-q-mathint-cm-1",
      sourceRef: "مسئله ترکیبی ریاضی و مکانیک",
    },
    {
      topicSlug: "optics",
      questionType: "descriptive",
      difficulty: 3,
      isHallidayInspired: true,
      stemFa: "پرتویی از هوا ($n_1=1$) با زاویه تابش $60^\\circ$ به شیشه ($n_2=\\sqrt{3}$) می‌تابد. زاویه شکست و زاویه انحراف پرتو را محاسبه کنید.",
      formulaHintLatex: "n_1\\sin\\theta_1 = n_2\\sin\\theta_2",
      options: null,
      correctOption: null,
      numericalAnswer: "30",
      numericalUnit: "deg",
      solutionSteps: [
        { step: "قانون اسنل:", math: "1\\cdot \\sin 60^\\circ = \\sqrt{3}\\sin\\theta_2 \\implies \\frac{\\sqrt{3}}{2} = \\sqrt{3}\\sin\\theta_2 \\implies \\sin\\theta_2 = \\frac{1}{2}" },
        { step: "زاویه شکست و انحراف:", math: "\\theta_2 = 30^\\circ, \\quad \\delta = \\theta_1 - \\theta_2 = 30^\\circ" },
      ],
      alternativeMethodFa: "دقت کنید در این مثال $\\theta_1 + \\theta_2 = 90^\\circ$؛ یعنی زاویه تابش دقیقاً برابر زاویه بروستر (قطبش کامل) است!",
      formulasUsed: ["n_1\\sin\\theta_1 = n_2\\sin\\theta_2"],
      keyTipsFa: "هرگاه $\\tan\\theta_B = n_2/n_1$، پرتوهای بازتابی و شکستی بر هم عمودند.",
      fingerprint: "seed-q-optics-snell-1",
      sourceRef: "مسئله تشریحی اپتیک هالیدی",
    },
  ];

  for (const q of seedQuestions) {
    const topicId = topicMap.get(q.topicSlug);
    if (!topicId) continue;
    await db
      .insert(questions)
      .values({
        topicId,
        questionType: q.questionType,
        difficulty: q.difficulty,
        isHallidayInspired: q.isHallidayInspired,
        stemFa: q.stemFa,
        formulaHintLatex: q.formulaHintLatex,
        options: q.options,
        correctOption: q.correctOption,
        numericalAnswer: q.numericalAnswer,
        numericalUnit: q.numericalUnit,
        solutionSteps: q.solutionSteps,
        alternativeMethodFa: q.alternativeMethodFa,
        formulasUsed: q.formulasUsed,
        keyTipsFa: q.keyTipsFa,
        fingerprint: q.fingerprint,
        sourceRef: q.sourceRef,
        isAiGenerated: false,
      })
      .onConflictDoNothing({ target: questions.fingerprint });
  }

  const allQuestions = await db.select().from(questions);
  const qIds = allQuestions.map((q) => q.id);

  // 6. All 7 Exam Types
  const examsData = [
    {
      slug: "placement-initial",
      titleFa: "آزمون تعیین سطح اولیه فیزیک و ریاضیات",
      examType: "placement",
      durationMinutes: 25,
      difficultyRange: "1-4",
      descriptionFa: "ارزیابی دقیق پیش‌نیازهای ریاضی و پایه فیزیک برای شخصی‌سازی مسیر مطالعه المپیاد.",
      questionIds: qIds.slice(0, 6),
    },
    {
      slug: "daily-sprint",
      titleFa: "آزمون روزانه: مرور سریع مفاهیم",
      examType: "daily",
      durationMinutes: 15,
      difficultyRange: "1-3",
      descriptionFa: "تست‌های کوتاه و استاندارد روزانه برای تثبیت حافظه بلندمدت.",
      questionIds: qIds.slice(0, 4),
    },
    {
      slug: "weekly-checkpoint",
      titleFa: "آزمون هفتگی جامع مکانیک و مدار",
      examType: "weekly",
      durationMinutes: 40,
      difficultyRange: "2-5",
      descriptionFa: "ارزیابی پیشرفت هفتگی همراه با کارنامه تحلیلی تفکیک‌شده بر اساس مبحث.",
      questionIds: qIds.slice(0, 7),
    },
    {
      slug: "chapter-mechanics-core",
      titleFa: "آزمون جامع فصل مکانیک (سطح هالیدی تا المپیاد)",
      examType: "chapter",
      durationMinutes: 45,
      difficultyRange: "2-5",
      descriptionFa: "سنجش تسلط بر حرکت‌شناسی، سطح شیب‌دار، انرژی و نوسان.",
      questionIds: qIds.slice(0, 6),
    },
    {
      slug: "mock-stage-1",
      titleFa: "شبیه‌ساز المپیاد فیزیک — مرحله اول",
      examType: "stage1",
      durationMinutes: 60,
      difficultyRange: "3-5",
      descriptionFa: "شبیه‌ساز زمان‌دار با ترکیب سؤالات مفهومی، محاسباتی و تحلیلی به سبک مرحله اول.",
      questionIds: qIds.slice(0, 7),
    },
    {
      slug: "mock-stage-2",
      titleFa: "شبیه‌ساز المپیاد فیزیک — مرحله دوم (تشریحی و اثباتی)",
      examType: "stage2",
      durationMinutes: 90,
      difficultyRange: "5-7",
      descriptionFa: "مسائل عمیق اثباتی، چندمرحله‌ای و خلاقانه مناسب آمادگی مرحله دوم کشوری.",
      questionIds: qIds.slice(4, 10),
    },
    {
      slug: "advanced-challenge",
      titleFa: "آزمون چالشی سطح پیشرفته (فراتر از هالیدی)",
      examType: "advanced",
      durationMinutes: 75,
      difficultyRange: "5-7",
      descriptionFa: "مجموعه‌ای از مسائل ترکیبی، تقارن مدار، نوسان و گرانش ویژه داوطلبان مدال.",
      questionIds: qIds.slice(4, 10),
    },
  ];

  for (const ex of examsData) {
    await db
      .insert(exams)
      .values({
        slug: ex.slug,
        titleFa: ex.titleFa,
        examType: ex.examType,
        durationMinutes: ex.durationMinutes,
        topicIds: [],
        questionIds: ex.questionIds,
        difficultyRange: ex.difficultyRange,
        descriptionFa: ex.descriptionFa,
      })
      .onConflictDoNothing({ target: exams.slug });
  }

  // 7. RAG Knowledge Base Sources (verified frameworks, no fake page numbers!)
  const existingKs = await db.select().from(knowledgeSources).limit(1);
  if (existingKs.length === 0) {
    await db.insert(knowledgeSources).values([
      {
        titleFa: "چارچوب مفهومی حرکت‌شناسی یک‌بعدی و دوبعدی (هالیدی)",
        sourceType: "book",
        domainSlug: "mechanics",
        topicSlug: "kinematics-1d",
        edition: "Halliday, Resnick & Walker (چارچوب آموزشی)",
        chapterRef: "مبحث حرکت روی خط راست و در صفحه",
        contentFa:
          "در حرکت با شتاب ثابت چهار معادله بنیادین وجود دارد. اما در مسائل المپیادی که شتاب تابعی از زمان یا مکان است، همواره از تعریف‌های دیفرانسیلی v = dx/dt، a = dv/dt و رابطه مستقل از زمان a = v dv/dx استفاده می‌کنیم. در حرکت پرتابی ایده‌آل، مؤلفه افقی سرعت ثابت می‌ماند و مسیر سهموی است.",
        formulasLatex: ["v = \\frac{dx}{dt}", "a = v\\frac{dv}{dx}", "R = \\frac{v_0^2\\sin(2\\theta)}{g}"],
        tags: ["حرکت", "شتاب", "پرتابی", "نمودار", "مکان", "سرعت", "هالیدی"],
        verified: true,
      },
      {
        titleFa: "قوانین نیوتن، اصطکاک و سطح شیب‌دار",
        sourceType: "book",
        domainSlug: "mechanics",
        topicSlug: "inclined-plane",
        edition: "Halliday, Resnick & Walker",
        chapterRef: "مبحث نیرو و حرکت",
        contentFa:
          "در مسائل سطح شیب‌دار باید ابتدا نمودار جسم آزاد (FBD) ترسیم شود. نیروی عمودی تکیه‌گاه روی سطح شیب‌دار بدون نیروی اضافی برابر N = mg cos θ است. اصطکاک ایستایی مقدار ثابت ندارد و تنها نامساوی f_s ≤ μ_s N را ارضا می‌کند. در گوه متحرک می‌توان از دستگاه نالخت همراه با نیروی مجازی -mA استفاده نمود.",
        formulasLatex: ["N = mg\\cos\\theta", "a = g(\\sin\\theta - \\mu_k\\cos\\theta)", "f_s \\le \\mu_s N"],
        tags: ["نیوتن", "اصطکاک", "سطح شیب‌دار", "گوه", "نیرو"],
        verified: true,
      },
      {
        titleFa: "قانون گاوس، پتانسیل و خازن‌ها",
        sourceType: "book",
        domainSlug: "em",
        topicSlug: "gauss-capacitor",
        edition: "Halliday, Resnick & Walker",
        chapterRef: "مبحث قانون گاوس و ظرفیت خازنی",
        contentFa:
          "قانون گاوس همیشه درست است، اما برای محاسبه مستقیم میدان الکتریکی تنها در تقارن‌های کروی، استوانه‌ای بی‌نهایت و صفحه‌ای بی‌نهایت کاربرد عملی دارد. شار الکتریکی گذرنده از هر سطح بسته تنها به بار محصور در آن وابسته است و به شکل سطح بستگی ندارد.",
        formulasLatex: ["\\oint \\vec{E}\\cdot d\\vec{A} = \\frac{q_{\\text{enc}}}{\\varepsilon_0}", "U = \\frac{1}{2}CV^2"],
        tags: ["گاوس", "میدان الکتریکی", "شار", "خازن", "کولن", "پتانسیل"],
        verified: true,
      },
      {
        titleFa: "قوانین کیرشهف و تقارن در مدارهای المپیادی",
        sourceType: "olympiad_archive",
        domainSlug: "em",
        topicSlug: "dc-circuits",
        edition: "مجموعه نکات آموزشی المپیاد فیزیک ایران",
        chapterRef: "روش‌های حل مدارهای DC",
        contentFa:
          "قانون جریان کیرشهف (KCL) از پایستگی بار الکتریکی و قانون حلقه (KVL) از پایستگی انرژی ناشی می‌شود. در مدارهای متقارن مانند مکعب مقاومتی، نقاط متقارن دارای پتانسیل برابرند و اتصال یا قطع شاخه‌های بین آن‌ها جریان را تغییر نمی‌دهد.",
        formulasLatex: ["\\sum I = 0", "\\sum V = 0", "R_{\\text{cube}} = \\frac{5}{6}R"],
        tags: ["مدار", "کیرشهف", "مقاومت", "مکعب", "تقارن", "جریان", "باتری"],
        verified: true,
      },
      {
        titleFa: "مشتق، انتگرال و معادلات دیفرانسیل در فیزیک",
        sourceType: "note",
        domainSlug: "math",
        topicSlug: "math-derivatives",
        edition: "آکادمی ریاضیات فیزیک",
        chapterRef: "فصل‌های ۶ تا ۸ ریاضیات فیزیک",
        contentFa:
          "مشتق به معنای نرخ لحظه‌ای تغییرات است: سرعت مشتق مکان، شتاب مشتق سرعت، جریان مشتق بار و نیرو منفی مشتق انرژی پتانسیل نسبت به مکان است. انتگرال نیز جمع پیوسته مؤلفه‌های بی‌نهایت کوچک است: کار نیروی متغیر، جابه‌جایی از روی سرعت و مرکز جرم جسم پیوسته با انتگرال معین محاسبه می‌شوند.",
        formulasLatex: ["v = \\frac{dx}{dt}", "F = -\\frac{dU}{dx}", "W = \\int F(x)\\,dx"],
        tags: ["مشتق", "انتگرال", "ریاضی", "دیفرانسیل", "بهینه‌سازی", "مرکز جرم"],
        verified: true,
      },
      {
        titleFa: "نوسانگر هماهنگ ساده و تقریب زاویه‌های کوچک",
        sourceType: "book",
        domainSlug: "mechanics",
        topicSlug: "shm-oscillations",
        edition: "Halliday, Resnick & Walker + یادداشت المپیادی",
        chapterRef: "مبحث نوسان‌ها",
        contentFa:
          "برای هر سیستمی که معادله حرکت آن به صورت d²q/dt² + ω²q = 0 باشد، دوره تناوب برابر T = 2π/ω است. روش انرژی (مشتق‌گیری از انرژی کل نسبت به زمان) سریع‌ترین ابزار برای به دست آوردن دوره تناوب آونگ فیزیکی و سیستم‌های مرکب است.",
        formulasLatex: ["\\ddot{x} + \\omega^2 x = 0", "T = 2\\pi\\sqrt{\\frac{I}{mgd}}"],
        tags: ["نوسان", "آونگ", "هماهنگ ساده", "فنر", "دوره تناوب"],
        verified: true,
      },
    ]);
  }

  // 8. Sample initial student progress, submissions, study plans & chat thread
  if (studentUser) {
    const allLessons = await db.select().from(lessons);
    for (let i = 0; i < Math.min(allLessons.length, 3); i++) {
      await db
        .insert(lessonProgress)
        .values({
          userId: studentUser.id,
          lessonId: allLessons[i].id,
          masteryScore: i === 0 ? 85 : i === 1 ? 58 : 42,
          status: i === 0 ? "completed" : "in_progress",
          lastSectionIndex: i === 0 ? 8 : 3,
          timeSpentMinutes: i === 0 ? 35 : 18,
        })
        .onConflictDoNothing();
    }

    const existingSubs = await db
      .select()
      .from(submissions)
      .where(eq(submissions.userId, studentUser.id))
      .limit(1);
    if (existingSubs.length === 0 && allQuestions.length >= 2) {
      await db.insert(submissions).values([
        {
          userId: studentUser.id,
          questionId: allQuestions[0].id,
          topicId: allQuestions[0].topicId,
          submittedText: "v = v0 + at = 0 + 4*5 = 20 m/s",
          score: 96,
          isCorrect: true,
          timeSpentSeconds: 45,
          strengths: ["انتخاب صحیح معادله حرکت", "ذکر یکای استاندارد m/s"],
          weaknesses: [],
          correctSolutionFa: "v = 20 m/s",
          gradingMode: "internal_engine",
        },
        {
          userId: studentUser.id,
          questionId: allQuestions[2].id,
          topicId: allQuestions[2].topicId,
          submittedText: "a = 10*sin(30) = 5 m/s^2",
          score: 52,
          isCorrect: false,
          timeSpentSeconds: 110,
          physicsErrors: ["نیروی اصطکاک جنبشی در معادله لحاظ نشده است."],
          formulaErrors: ["باید از a = g(sin θ - μ cos θ) استفاده کنید."],
          strengths: ["تجزیه صحیح مؤلفه وزن"],
          weaknesses: ["عدم لحاظ اصطکاک در سطح شیب‌دار"],
          correctSolutionFa: "a ≈ 3.27 m/s^2",
          gradingMode: "internal_engine",
        },
      ]);
    }

    const existingPlans = await db
      .select()
      .from(studyPlans)
      .where(eq(studyPlans.userId, studentUser.id))
      .limit(1);
    if (existingPlans.length === 0) {
      const today = new Date().toISOString().slice(0, 10);
      await db.insert(studyPlans).values([
        {
          userId: studentUser.id,
          planDate: today,
          blockType: "lesson",
          titleFa: "مطالعه مفهومی سطح شیب‌دار و زاویه اصطکاک",
          topicSlug: "inclined-plane",
          durationMinutes: 35,
          isCompleted: false,
          priority: 1,
          notesFa: "پیشنهاد خودکار بر اساس خطای ثبت‌شده در مسئله سطح شیب‌دار",
        },
        {
          userId: studentUser.id,
          planDate: today,
          blockType: "weak_topic",
          titleFa: "تمرین هدفمند ۳ سؤال اصطکاک و نمودار جسم آزاد",
          topicSlug: "inclined-plane",
          durationMinutes: 25,
          isCompleted: false,
          priority: 1,
          notesFa: "تمرکز بر تشخیص تفاوت اصطکاک ایستایی و جنبشی",
        },
        {
          userId: studentUser.id,
          planDate: today,
          blockType: "review",
          titleFa: "مرور نکات طلایی حرکت‌شناسی یک‌بعدی و مشتق",
          topicSlug: "kinematics-1d",
          durationMinutes: 20,
          isCompleted: true,
          priority: 2,
          notesFa: "تثبیت ارتباط شیب نمودار v-t و شتاب",
        },
        {
          userId: studentUser.id,
          planDate: today,
          blockType: "exam",
          titleFa: "آزمون روزانه مرور سریع مفاهیم",
          topicSlug: "all",
          durationMinutes: 15,
          isCompleted: false,
          priority: 2,
          notesFa: "تمرین مدیریت زمان مرحله اول",
        },
      ]);
    }

    const existingThreads = await db
      .select()
      .from(chatThreads)
      .where(eq(chatThreads.userId, studentUser.id))
      .limit(1);
    if (existingThreads.length === 0) {
      const [thread] = await db
        .insert(chatThreads)
        .values({
          userId: studentUser.id,
          titleFa: "راهنمایی مسئله سطح شیب‌دار و اصطکاک",
          persona: "olympiad_coach",
        })
        .returning();
      await db.insert(chatMessages).values([
        {
          threadId: thread.id,
          role: "user",
          content: "روی سطح شیب‌دار همیشه قاطی می‌کنم که نیروی عمودی تکیه‌گاه چرا برابر mg نیست؟",
        },
        {
          threadId: thread.id,
          role: "assistant",
          content:
            "سؤال بسیار خوبی است! نیروی عمودی سطح ($N$) تنها برای جلوگیری از فرورفتن جسم در سطح به وجود می‌آید. وقتی سطح زاویه $\\theta$ دارد، تنها مؤلفه عمود بر سطح وزن ($mg\\cos\\theta$) جسم را به سطح فشار می‌دهد؛ پس در حالتی که نیروی عمودی دیگری نباشد:\n$$N = mg\\cos\\theta$$\nبرای امتحان شهودت، زاویه $\\theta = 90^\\circ$ (دیوار عمودی) را در نظر بگیر: وزن اصلاً جسم را به دیوار فشار نمی‌دهد و $N = mg\\cos 90^\\circ = 0$!",
          latexSnippet: "N = mg\\cos\\theta",
          metadata: {
            sources: [
              {
                title: "قوانین نیوتن، اصطکاک و سطح شیب‌دار",
                chapterRef: "مبحث نیرو و حرکت",
                domainSlug: "mechanics",
              },
            ],
            formulas: ["N = mg\\cos\\theta"],
            scientificLevel: "چارچوب مفهومی هالیدی",
            mode: "internal_engine",
          },
        },
      ]);
    }
  }

  console.log("✅ بذرپاشی با موفقیت انجام شد.");
}

seed()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error("❌ خطا در بذرپاشی:", err);
    process.exit(1);
  });
