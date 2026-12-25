import { evaluate } from "mathjs";
import type { StepCheckItem } from "@/db/schema";
import { toEnglishDigits } from "@/lib/utils";

export interface GradingResult {
  score: number;
  isCorrect: boolean;
  stepAnalysis: StepCheckItem[];
  mathErrors: string[];
  physicsErrors: string[];
  formulaErrors: string[];
  unitErrors: string[];
  strengths: string[];
  weaknesses: string[];
  correctSolutionFa: string;
  gradingMode: "live_api" | "internal_engine";
}

const VALID_UNIT_PATTERNS = [
  /m\/s\^?2/i,
  /m\/s/i,
  /\b(m|kg|s|N|J|W|A|V|C|Hz|rad|Pa|K|Ω|ohm|N·m|N\*m|%)\b/i,
  /متر|ثانیه|نیوتن|ژول|وات|آمپر|ولت|کولن|کیلوگرم|اهم|درصد/,
];

function extractFinalNumber(text: string): number | null {
  const normalized = toEnglishDigits(text).replace(/,/g, "");
  // Look for "پاسخ = X" or "= X" near the end
  const eqMatches = [...normalized.matchAll(/=\s*(-?\d+(?:\.\d+)?(?:e[+-]?\d+)?)/gi)];
  if (eqMatches.length > 0) {
    return Number(eqMatches[eqMatches.length - 1][1]);
  }
  const nums = [...normalized.matchAll(/-?\d+(?:\.\d+)?/g)];
  if (nums.length > 0) {
    return Number(nums[nums.length - 1][0]);
  }
  return null;
}

export function gradeStudentSolution(input: {
  submittedText: string;
  expectedNumerical?: string | null;
  expectedUnit?: string | null;
  expectedFormulas?: string[];
  solutionSummaryFa?: string;
  hasImageAttachment?: boolean;
}): GradingResult {
  const text = toEnglishDigits(input.submittedText).trim();
  const lines = text
    .split(/\n+/)
    .map((l) => l.trim())
    .filter(Boolean);

  const stepAnalysis: StepCheckItem[] = [];
  const mathErrors: string[] = [];
  const physicsErrors: string[] = [];
  const formulaErrors: string[] = [];
  const unitErrors: string[] = [];
  const strengths: string[] = [];
  const weaknesses: string[] = [];

  if (input.hasImageAttachment && lines.length === 0) {
    return {
      score: 0,
      isCorrect: false,
      stepAnalysis: [
        {
          line: "تصویر دست‌نویس دریافت شد",
          status: "warning",
          feedback:
            "در حالت آفلاین (بدون کلید API بینایی ماشین)، خوانش خودکار متن تصویر دست‌نویس فعال نیست. لطفاً مراحل کلیدی یا عدد نهایی خود را در کادر متن نیز وارد کنید تا خط‌به‌خط بررسی شود.",
        },
      ],
      mathErrors: [],
      physicsErrors: [],
      formulaErrors: [],
      unitErrors: [],
      strengths: ["تلاش برای مستندسازی کامل راه‌حل روی کاغذ"],
      weaknesses: ["نیاز به اتصال API مدل Vision برای OCR خودکار دست‌نوشته"],
      correctSolutionFa:
        input.solutionSummaryFa ?? "لطفاً راه‌حل متنی خود را همراه با عدد نهایی و یکا ثبت کنید.",
      gradingMode: "internal_engine",
    };
  }

  let score = 30;

  // 1. Check inline arithmetic equations using safe mathjs evaluation
  for (const line of lines) {
    const eqParts = line.split("=");
    if (eqParts.length === 2) {
      const lhs = eqParts[0].replace(/[^0-9+\-*/().^\s]/g, "").trim();
      const rhsRaw = eqParts[1].trim().split(/\s+/)[0];
      const rhs = Number(rhsRaw);
      if (lhs && /[0-9]/.test(lhs) && /[+\-*/^]/.test(lhs) && Number.isFinite(rhs)) {
        try {
          const evaluated = Number(evaluate(lhs));
          if (Number.isFinite(evaluated)) {
            if (Math.abs(evaluated - rhs) <= Math.max(0.05, Math.abs(evaluated) * 0.02)) {
              stepAnalysis.push({
                line,
                status: "correct",
                feedback: `محاسبه دقیق است (${Math.round(evaluated * 100) / 100}).`,
              });
              score += 10;
            } else {
              stepAnalysis.push({
                line,
                status: "error",
                feedback: `خطای محاسباتی: مقدار صحیح عبارت سمت چپ حدود ${Math.round(evaluated * 100) / 100} است، نه ${rhs}.`,
              });
              mathErrors.push(`در گام «${line}»، حاصل ریاضی صحیح ${Math.round(evaluated * 100) / 100} می‌باشد.`);
            }
            continue;
          }
        } catch {
          // symbolic line; evaluate normally below
        }
      }
    }

    if (/[a-zA-Z\\]|sin|cos|sqrt|int|dx|F|v|a|E|K|U|R|V|I/.test(line)) {
      stepAnalysis.push({
        line,
        status: "correct",
        feedback: "ساختار رابطه‌سازی و نمادگذاری فیزیکی شناسایی شد.",
      });
    } else {
      stepAnalysis.push({
        line,
        status: "warning",
        feedback: "توصیه می‌شود در این خط فرمول پایه یا یکای کمیت نیز تصریح شود.",
      });
    }
  }

  // 2. Formula presence check
  const hasFormulaSyntax = /=/.test(text) && /[a-zA-Z]/.test(text);
  if (hasFormulaSyntax) {
    strengths.push("استفاده از معادله‌سازی نمادین پیش از جایگذاری عددی");
    score += 15;
  } else {
    formulaErrors.push("فرمول اصلی فیزیکی پیش از جایگذاری اعداد صراحتاً نوشته نشده است.");
    weaknesses.push("ضرورت نوشتن رابطه پارامتریک (مانند $F=ma$ یا $K_i+U_i=K_f+U_f$) پیش از محاسبه عددی");
  }

  // 3. Unit checking
  const hasUnit = VALID_UNIT_PATTERNS.some((pat) => pat.test(text));
  if (hasUnit) {
    strengths.push("رعایت نوشتن یکای فیزیکی در پاسخ");
    score += 10;
    if (input.expectedUnit && !text.toLowerCase().includes(input.expectedUnit.toLowerCase()) && !text.includes("متر") && !text.includes("ثانیه") && !text.includes("نیوتن") && !text.includes("ژول") && !text.includes("آمپر")) {
      unitErrors.push(`یکای مورد انتظار مسئله «${input.expectedUnit}» است؛ مطمئن شوید تبدیل یکا را درست انجام داده‌اید.`);
    }
  } else {
    unitErrors.push(
      input.expectedUnit
        ? `یکای نهایی (${input.expectedUnit}) در پاسخ ذکر نشده است. در المپیاد، حذف یکا باعث کسر نمره می‌شود.`
        : "هیچ یکای استاندارد SI در پاسخ یافت نشد. همواره ابعاد و یکا را کنترل کنید."
    );
    weaknesses.push("بی‌توجهی به ذکر یکاهای SI و کنترل ابعادی پاسخ");
  }

  // 4. Numerical accuracy check
  let isCorrect = false;
  if (input.expectedNumerical !== undefined && input.expectedNumerical !== null && input.expectedNumerical !== "") {
    const target = Number(input.expectedNumerical);
    const studentNum = extractFinalNumber(text);
    if (studentNum !== null && Number.isFinite(target)) {
      const tol = Math.max(0.15, Math.abs(target) * 0.03);
      if (Math.abs(studentNum - target) <= tol) {
        score = Math.min(100, Math.max(score, 90) - unitErrors.length * 8);
        isCorrect = true;
        strengths.push(`مقدار عددی نهایی (${studentNum}) با پاسخ دقیق مسئله مطابقت دارد.`);
      } else {
        // Detect classic physics mistakes (e.g. factor of 2, missing 1/2, sign error)
        if (Math.abs(studentNum - target * 2) <= tol * 2) {
          physicsErrors.push("احتمال فراموش کردن ضریب $\\frac{1}{2}$ در فرمول انرژی جنبشی یا شتاب ثابت وجود دارد.");
        } else if (Math.abs(studentNum - -target) <= tol) {
          physicsErrors.push("بزرگی پاسخ صحیح است اما علامت جهت/بردار اشتباه انتخاب شده است.");
        } else {
          physicsErrors.push(`مقدار نهایی گزارش‌شده (${studentNum}) با پاسخ مورد انتظار (${target}) اختلاف دارد. فرضیات مسئله و تجزیه برداری را بازبینی کنید.`);
        }
        weaknesses.push("نیاز به بازبینی دقیق مراحل مدلسازی فیزیکی و جایگذاری نهایی");
        score = Math.min(score, 62);
      }
    } else {
      physicsErrors.push("عدد نهایی مشخصی در متن پاسخ یافت نشد.");
      score = Math.min(score, 50);
    }
  } else {
    // Open-ended grading heuristic
    score = Math.min(92, Math.max(45, score + (lines.length >= 3 ? 15 : 0)));
    isCorrect = score >= 75 && mathErrors.length === 0;
  }

  // 5. Formula match hint
  if (input.expectedFormulas && input.expectedFormulas.length > 0 && !isCorrect) {
    formulaErrors.push(`روابط کلیدی مرتبط با این مسئله: ${input.expectedFormulas.join("  ،  ")}`);
  }

  if (strengths.length === 0) {
    strengths.push("شروع تلاش برای حل مسئله و ثبت گام‌های اولیه");
  }

  return {
    score: Math.max(10, Math.min(100, Math.round(score))),
    isCorrect,
    stepAnalysis,
    mathErrors,
    physicsErrors,
    formulaErrors,
    unitErrors,
    strengths,
    weaknesses,
    correctSolutionFa:
      input.solutionSummaryFa ??
      "برای مشاهده راه‌حل تشریحی کامل، می‌توانید این سؤال را از بانک سؤال انتخاب کرده یا از معلم هوش مصنوعی راهنمایی مرحله‌ای بگیرید.",
    gradingMode: "internal_engine",
  };
}
