import crypto from "crypto";
import type { QuestionOption, SolutionStep } from "@/db/schema";

export interface GeneratedQuestionPayload {
  topicSlug: string;
  questionType:
    | "mcq"
    | "descriptive"
    | "computational"
    | "conceptual"
    | "proof"
    | "hybrid"
    | "analytical"
    | "multistep"
    | "creative";
  difficulty: number; // 1..7
  isHallidayInspired: boolean;
  stemFa: string;
  formulaHintLatex: string;
  options: QuestionOption[] | null;
  correctOption: string | null;
  numericalAnswer: string;
  numericalUnit: string;
  solutionSteps: SolutionStep[];
  alternativeMethodFa: string;
  formulasUsed: string[];
  keyTipsFa: string;
  fingerprint: string;
  sourceRef: string;
  isAiGenerated: boolean;
}

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function buildMcqOptions(correct: number, unit: string): {
  options: QuestionOption[];
  correctKey: string;
} {
  const factors = [0.5, 0.75, 1.25, 1.5, 2.0, 0.8];
  const distractors = new Set<number>();
  let tries = 0;
  while (distractors.size < 3 && tries < 40) {
    tries++;
    const f = pick(factors);
    const val = round2(Math.max(0.1, correct * f + (Math.random() - 0.5) * 0.6));
    if (Math.abs(val - correct) > Math.max(0.2, Math.abs(correct) * 0.08)) {
      distractors.add(val);
    }
  }
  while (distractors.size < 3) {
    distractors.add(round2(correct + distractors.size * 2.5 + 1.5));
  }
  const all = [round2(correct), ...Array.from(distractors)];
  // Shuffle
  for (let i = all.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [all[i], all[j]] = [all[j], all[i]];
  }
  const keys = ["الف", "ب", "ج", "د"];
  let correctKey = "الف";
  const options = all.map((val, idx) => {
    const key = keys[idx];
    if (val === round2(correct)) correctKey = key;
    return {
      key,
      text: `$${val} \\, \\mathrm{${unit}}$`,
    };
  });
  return { options, correctKey };
}

function makeFingerprint(topicSlug: string, stem: string, salt: string): string {
  return crypto
    .createHash("sha256")
    .update(`${topicSlug}::${stem}::${salt}`)
    .digest("hex")
    .slice(0, 32);
}

export function generateParametricQuestion(params: {
  topicSlug?: string;
  difficulty?: number;
  questionType?: GeneratedQuestionPayload["questionType"];
  hallidayOnly?: boolean;
}): GeneratedQuestionPayload {
  const difficulty = Math.max(1, Math.min(7, params.difficulty ?? randInt(1, 5)));
  const requestedType = params.questionType ?? pick(["mcq", "computational", "analytical", "multistep"]);
  const salt = `${Date.now()}-${Math.random()}`;

  const pool = [
    "kinematics-1d",
    "kinematics-2d",
    "inclined-plane",
    "circular-motion",
    "work-energy",
    "momentum-collisions",
    "rotational-dynamics",
    "shm-oscillations",
    "coulomb-field",
    "gauss-capacitor",
    "dc-circuits",
    "magnetic-induction",
    "thermodynamics",
    "waves-sound",
    "optics",
    "math-derivatives",
    "math-integrals",
    "math-vectors",
    "math-diffeq",
  ];

  let slug = params.topicSlug && params.topicSlug !== "all" ? params.topicSlug : pick(pool);
  // Map broad aliases to parametric templates
  if (slug.includes("newton") || slug.includes("friction")) slug = "inclined-plane";
  else if (slug.includes("relative") || slug.includes("graph")) slug = "kinematics-1d";
  else if (slug.includes("projectile") || slug.includes("2d")) slug = "kinematics-2d";
  else if (slug.includes("grav")) slug = "circular-motion";
  else if (slug.includes("torque") || slug.includes("center") || slug.includes("equilib")) slug = "rotational-dynamics";
  else if (slug.includes("pendulum") || slug.includes("shm")) slug = "shm-oscillations";
  else if (slug.includes("electric") || slug.includes("coulomb") || slug.includes("potential")) slug = "coulomb-field";
  else if (slug.includes("gauss") || slug.includes("capacitor")) slug = "gauss-capacitor";
  else if (slug.includes("kirchhoff") || slug.includes("circuit") || slug.includes("resist")) slug = "dc-circuits";
  else if (slug.includes("magnet") || slug.includes("induction")) slug = "magnetic-induction";
  else if (slug.includes("thermo") || slug.includes("heat")) slug = "thermodynamics";
  else if (slug.includes("wave") || slug.includes("sound")) slug = "waves-sound";
  else if (slug.includes("optic") || slug.includes("light") || slug.includes("modern")) slug = "optics";
  else if (slug.includes("deriv") || slug.includes("calc")) slug = "math-derivatives";
  else if (slug.includes("integ")) slug = "math-integrals";
  else if (slug.includes("vec") || slug.includes("trig")) slug = "math-vectors";
  else if (slug.includes("diff")) slug = "math-diffeq";

  const g = 10;

  // Template switch
  if (slug === "kinematics-2d") {
    const v0 = randInt(12, 40) + (difficulty >= 4 ? 5 : 0);
    const angle = pick([30, 37, 45, 53, 60]);
    const rad = (angle * Math.PI) / 180;
    const range = round2((v0 * v0 * Math.sin(2 * rad)) / g);
    const hMax = round2((v0 * v0 * Math.sin(rad) ** 2) / (2 * g));
    const askRange = difficulty <= 3 || Math.random() > 0.4;
    const ans = askRange ? range : hMax;
    const stemFa =
      difficulty >= 5
        ? `گلوله‌ای با سرعت اولیه $v_0 = ${v0}\\,\\mathrm{m/s}$ و زاویه $\\theta = ${angle}^\\circ$ نسبت به افق از سطح زمین پرتاب می‌شود ($g = 10\\,\\mathrm{m/s^2}$). با چشم‌پوشی از مقاومت هوا، ${askRange ? "بُرد افقی گلوله" : "بیشینه ارتفاع گلوله"} را بیابید و نشان دهید در چه زاویه‌ای انرژی جنبشی در اوج حداقل است.`
        : `جسمی با سرعت اولیه $v_0 = ${v0}\\,\\mathrm{m/s}$ تحت زاویه $\\theta = ${angle}^\\circ$ بالای افق پرتاب می‌شود. با فرض $g = 10\\,\\mathrm{m/s^2}$، ${askRange ? "بُرد افقی پرتابه ($R$)" : "بیشینه ارتفاع ($H_{\\max}$)"} چقدر است؟`;
    const { options, correctKey } = buildMcqOptions(ans, "m");
    return {
      topicSlug: "kinematics-2d",
      questionType: requestedType,
      difficulty,
      isHallidayInspired: params.hallidayOnly ?? true,
      stemFa,
      formulaHintLatex: askRange ? "R = \\frac{v_0^2 \\sin(2\\theta)}{g}" : "H_{\\max} = \\frac{v_0^2 \\sin^2\\theta}{2g}",
      options: requestedType === "mcq" ? options : null,
      correctOption: requestedType === "mcq" ? correctKey : null,
      numericalAnswer: String(ans),
      numericalUnit: "m",
      solutionSteps: [
        { step: "تجزیه بردار سرعت اولیه به مؤلفه‌های افقی و قائم:", math: `v_{0x} = ${v0}\\cos${angle}^\\circ = ${round2(v0 * Math.cos(rad))}\\,\\mathrm{m/s}, \\quad v_{0y} = ${v0}\\sin${angle}^\\circ = ${round2(v0 * Math.sin(rad))}\\,\\mathrm{m/s}` },
        { step: askRange ? "محاسبه زمان کل پرواز از شرط $y=0$:" : "استفاده از شرط $v_y=0$ در نقطه اوج:", math: askRange ? `T = \\frac{2v_{0y}}{g} = ${round2((2 * v0 * Math.sin(rad)) / g)}\\,\\mathrm{s}` : `H_{\\max} = \\frac{v_{0y}^2}{2g}` },
        { step: "جایگذاری عددی و کنترل ابعاد:", math: askRange ? `R = v_{0x} \\cdot T = \\frac{${v0}^2 \\sin(${2 * angle}^\\circ)}{10} = ${ans}\\,\\mathrm{m}` : `H_{\\max} = \\frac{(${round2(v0 * Math.sin(rad))})^2}{20} = ${ans}\\,\\mathrm{m}`, note: "یکای خروجی متر ($\\mathrm{m}$) و از نظر ابعادی سازگار است." },
      ],
      alternativeMethodFa: "می‌توان با استفاده از قضیه کار و انرژی مکانیکی در راستای قائم برای $H_{\\max}$ به همین رابطه رسید: $\\frac{1}{2}mv_{0y}^2 = mgH_{\\max}$. برای برد، معادله مسیر سهموی $y(x)$ را مساوی صفر قرار می‌دهیم.",
      formulasUsed: ["R = \\frac{v_0^2 \\sin(2\\theta)}{g}", "H_{\\max} = \\frac{v_0^2 \\sin^2\\theta}{2g}"],
      keyTipsFa: "در حرکت پرتابی ایده‌آل، مؤلفه افقی سرعت ثابت می‌ماند و کمترین سرعت کل در نقطه اوج رخ می‌دهد ($v_{\\min} = v_0\\cos\\theta$).",
      fingerprint: makeFingerprint("kinematics-2d", stemFa, salt),
      sourceRef: "موتور تولید سؤال پارامتریک — الهام‌گرفته از هالیدی (حرکت دوبعدی)",
      isAiGenerated: true,
    };
  }

  if (slug === "inclined-plane") {
    const m = randInt(2, 12);
    const theta = pick([30, 37, 45, 53]);
    const mu = pick([0.1, 0.2, 0.25, 0.3, 0.4]);
    const rad = (theta * Math.PI) / 180;
    const rawA = g * (Math.sin(rad) - mu * Math.cos(rad));
    const a = round2(Math.max(0.2, rawA));
    const stemFa = `بلوکی به جرم $m = ${m}\\,\\mathrm{kg}$ روی سطح شیب‌داری با زاویه $\\theta = ${theta}^\\circ$ نسبت به افق قرار دارد. اگر ضریب اصطکاک جنبشی بین بلوک و سطح $\\mu_k = ${mu}$ باشد ($g = 10\\,\\mathrm{m/s^2}$)، شتاب حرکت بلوک رو به پایین سطح شیب‌دار را محاسبه کنید.`;
    const { options, correctKey } = buildMcqOptions(a, "m/s^2");
    return {
      topicSlug: "inclined-plane",
      questionType: requestedType,
      difficulty,
      isHallidayInspired: true,
      stemFa,
      formulaHintLatex: "a = g(\\sin\\theta - \\mu_k \\cos\\theta)",
      options: requestedType === "mcq" ? options : null,
      correctOption: requestedType === "mcq" ? correctKey : null,
      numericalAnswer: String(a),
      numericalUnit: "m/s^2",
      solutionSteps: [
        { step: "رسم نمودار جسم آزاد (FBD) و تعیین نیروی عمودی سطح:", math: `N = mg\\cos\\theta = ${round2(m * g * Math.cos(rad))}\\,\\mathrm{N}` },
        { step: "محاسبه نیروی اصطکاک جنبشی مخالف حرکت:", math: `f_k = \\mu_k N = ${round2(mu * m * g * Math.cos(rad))}\\,\\mathrm{N}` },
        { step: "نوشتن قانون دوم نیوتن در راستای شیب:", math: `mg\\sin\\theta - f_k = ma \\implies a = 10(\\sin${theta}^\\circ - ${mu}\\cos${theta}^\\circ) = ${a}\\,\\mathrm{m/s^2}` },
      ],
      alternativeMethodFa: "می‌توان با استفاده از قضیه کار و انرژی برای جابه‌جایی فرضی $d$ نوشت: $mgd\\sin\\theta - \\mu_k mg\\cos\\theta \\cdot d = \\frac{1}{2}mv^2$ و سپس از $v^2=2ad$ مقدار شتاب را یافت.",
      formulasUsed: ["N = mg\\cos\\theta", "f_k = \\mu_k N", "\\sum F = ma"],
      keyTipsFa: "دقت کنید شتاب بلوک آزاد روی سطح شیب‌دار مستقل از جرم $m$ است! این نکته برای کنترل سریع گزینه‌ها بسیار ارزشمند است.",
      fingerprint: makeFingerprint("inclined-plane", stemFa, salt),
      sourceRef: "موتور تولید سؤال پارامتریک — الهام‌گرفته از هالیدی (قوانین نیوتن)",
      isAiGenerated: true,
    };
  }

  if (slug === "work-energy") {
    const m = randInt(1, 8);
    const k = randInt(100, 800);
    const v = randInt(2, 10);
    const xMax = round2(Math.sqrt((m * v * v) / k));
    const stemFa = `جسمی به جرم $m = ${m}\\,\\mathrm{kg}$ با سرعت $v = ${v}\\,\\mathrm{m/s}$ روی یک سطح افقی بی‌اصطکاک به فنر افقی سبکی با ثابت $k = ${k}\\,\\mathrm{N/m}$ برخورد می‌کند. بیشینه فشردگی فنر ($x_{\\max}$) چقدر است؟`;
    const { options, correctKey } = buildMcqOptions(xMax, "m");
    return {
      topicSlug: "work-energy",
      questionType: requestedType,
      difficulty,
      isHallidayInspired: true,
      stemFa,
      formulaHintLatex: "\\frac{1}{2}mv^2 = \\frac{1}{2}kx_{\\max}^2",
      options: requestedType === "mcq" ? options : null,
      correctOption: requestedType === "mcq" ? correctKey : null,
      numericalAnswer: String(xMax),
      numericalUnit: "m",
      solutionSteps: [
        { step: "چون سطح بدون اصطکاک است و فنر ایده‌آل می‌باشد، انرژی مکانیکی پایسته است:", math: "K_i + U_i = K_f + U_f" },
        { step: "در لحظه بیشینه فشردگی، سرعت لحظه‌ای جسم صفر است:", math: `\\frac{1}{2}(${m})(${v})^2 = \\frac{1}{2}(${k})x_{\\max}^2` },
        { step: "حل معادله برای $x_{\\max}$:", math: `x_{\\max} = v\\sqrt{\\frac{m}{k}} = ${v}\\sqrt{\\frac{${m}}{${k}}} = ${xMax}\\,\\mathrm{m}` },
      ],
      alternativeMethodFa: "می‌توان سیستم را یک نوسانگر هماهنگ ساده با بسامد زاویه‌ای $\\omega = \\sqrt{k/m}$ در نظر گرفت. بیشینه سرعت برابر $v_{\\max} = A\\omega$ است، پس دامنه $A = x_{\\max} = v/\\omega = v\\sqrt{m/k}$.",
      formulasUsed: ["K = \\frac{1}{2}mv^2", "U_s = \\frac{1}{2}kx^2", "\\omega = \\sqrt{k/m}"],
      keyTipsFa: "در تحلیل ابعادی، نسبت $m/k$ واحد $\\mathrm{s^2}$ دارد؛ پس $v\\sqrt{m/k}$ واحد $\\mathrm{m}$ می‌دهد.",
      fingerprint: makeFingerprint("work-energy", stemFa, salt),
      sourceRef: "موتور تولید سؤال پارامتریک — پایستگی انرژی",
      isAiGenerated: true,
    };
  }

  if (slug === "momentum-collisions") {
    const m1 = randInt(2, 8);
    const m2 = randInt(2, 10);
    const v1 = randInt(4, 14);
    const vf = round2((m1 * v1) / (m1 + m2));
    const lossRatio = round2((m2 / (m1 + m2)) * 100);
    const askLoss = difficulty >= 4;
    const ans = askLoss ? lossRatio : vf;
    const unit = askLoss ? "\\%" : "m/s";
    const stemFa = `جسمی به جرم $m_1 = ${m1}\\,\\mathrm{kg}$ با سرعت $v_1 = ${v1}\\,\\mathrm{m/s}$ در راستای افقی حرکت می‌کند و با جسم ساکن $m_2 = ${m2}\\,\\mathrm{kg}$ برخورد کاملاً ناکشسان (چسبنده) انجام می‌دهد. ${askLoss ? "چند درصد از انرژی جنبشی اولیه در این برخورد تلف می‌شود؟" : "سرعت مجموعه پس از برخورد چقدر است؟"}`;
    const { options, correctKey } = buildMcqOptions(ans, askLoss ? "%" : "m/s");
    return {
      topicSlug: "momentum-collisions",
      questionType: requestedType,
      difficulty,
      isHallidayInspired: true,
      stemFa,
      formulaHintLatex: "m_1 v_1 = (m_1 + m_2) v_f",
      options: requestedType === "mcq" ? options : null,
      correctOption: requestedType === "mcq" ? correctKey : null,
      numericalAnswer: String(ans),
      numericalUnit: askLoss ? "%" : "m/s",
      solutionSteps: [
        { step: "پایستگی تکانه خطی در نبود نیروی خارجی افقی:", math: `v_f = \\frac{m_1 v_1}{m_1 + m_2} = \\frac{${m1} \\times ${v1}}{${m1 + m2}} = ${vf}\\,\\mathrm{m/s}` },
        { step: askLoss ? "مقایسه انرژی جنبشی قبل و بعد از برخورد:" : "بررسی وضعیت نهایی:", math: askLoss ? `\\frac{\\Delta K_{\\text{loss}}}{K_i} = \\frac{m_2}{m_1 + m_2} = \\frac{${m2}}{${m1 + m2}} = ${lossRatio}\\%` : `p_f = (${m1}+${m2})(${vf}) = ${round2((m1 + m2) * vf)}\\,\\mathrm{kg\\cdot m/s}` },
      ],
      alternativeMethodFa: "در دستگاه مرکز جرم (CM)، سرعت مرکز جرم $v_{cm} = \\frac{m_1 v_1}{m_1+m_2}$ است و در برخورد کاملاً ناکشسان، کل انرژی جنبشی نسبی نسبت به مرکز جرم تلف می‌شود.",
      formulasUsed: ["\\vec{p}_i = \\vec{p}_f", "\\Delta K = \\frac{1}{2}\\mu v_{\\text{rel}}^2"],
      keyTipsFa: "درصد اتلاف انرژی در برخورد کاملاً ناکشسان به یک جرم ساکن، مستقل از سرعت اولیه $v_1$ است!",
      fingerprint: makeFingerprint("momentum-collisions", stemFa, salt),
      sourceRef: "موتور تولید سؤال پارامتریک — برخورد و تکانه",
      isAiGenerated: true,
    };
  }

  if (slug === "rotational-dynamics") {
    const m = randInt(2, 10);
    const r = round2(randInt(2, 8) / 10);
    const alpha = randInt(2, 10);
    const tau = round2(0.5 * m * r * r * alpha);
    const stemFa = `یک استوانه توپُر همگن به جرم $m = ${m}\\,\\mathrm{kg}$ و شعاع $R = ${r}\\,\\mathrm{m}$ می‌تواند بدون اصطکاک حول محور تقارن خود بچرخد ($I = \\frac{1}{2}mR^2$). برای ایجاد شتاب زاویه‌ای $\\alpha = ${alpha}\\,\\mathrm{rad/s^2}$ چه گشتاوری ($\\tau$) لازم است؟`;
    const { options, correctKey } = buildMcqOptions(tau, "N\\cdot m");
    return {
      topicSlug: "rotational-dynamics",
      questionType: requestedType,
      difficulty,
      isHallidayInspired: true,
      stemFa,
      formulaHintLatex: "\\tau = I\\alpha = \\frac{1}{2}mR^2\\alpha",
      options: requestedType === "mcq" ? options : null,
      correctOption: requestedType === "mcq" ? correctKey : null,
      numericalAnswer: String(tau),
      numericalUnit: "N·m",
      solutionSteps: [
        { step: "محاسبه لختی دورانی استوانه توپر حول محور مرکزی:", math: `I = \\frac{1}{2}mR^2 = \\frac{1}{2}(${m})(${r})^2 = ${round2(0.5 * m * r * r)}\\,\\mathrm{kg\\cdot m^2}` },
        { step: "اعمال قانون دوم نیوتن برای حرکت دورانی:", math: `\\tau = I\\alpha = ${round2(0.5 * m * r * r)} \\times ${alpha} = ${tau}\\,\\mathrm{N\\cdot m}` },
      ],
      alternativeMethodFa: "می‌توان نرخ تغییر تکانه زاویه‌ای $L = I\\omega$ را مشتق گرفت: $\\tau = dL/dt = I(d\\omega/dt) = I\\alpha$.",
      formulasUsed: ["I_{\\text{cyl}} = \\frac{1}{2}mR^2", "\\tau = I\\alpha"],
      keyTipsFa: "همواره بین لختی دورانی پوسته نازک ($mR^2$) و دیسک توپر ($\\frac{1}{2}mR^2$) تفکیک قائل شوید.",
      fingerprint: makeFingerprint("rotational-dynamics", stemFa, salt),
      sourceRef: "موتور تولید سؤال پارامتریک — دینامیک دورانی",
      isAiGenerated: true,
    };
  }

  if (slug === "shm-oscillations") {
    const L = round2(randInt(5, 25) / 10);
    const T = round2(2 * Math.PI * Math.sqrt(L / g));
    const stemFa = `طول یک آونگ ساده در محلی که $g = 10\\,\\mathrm{m/s^2}$ است برابر $L = ${L}\\,\\mathrm{m}$ می‌باشد. در تقریب زاویه‌های کوچک، دوره تناوب نوسان آونگ ($T$) چند ثانیه است؟ ($\\pi \\approx 3.14$)`;
    const { options, correctKey } = buildMcqOptions(T, "s");
    return {
      topicSlug: "shm-oscillations",
      questionType: requestedType,
      difficulty,
      isHallidayInspired: true,
      stemFa,
      formulaHintLatex: "T = 2\\pi\\sqrt{\\frac{L}{g}}",
      options: requestedType === "mcq" ? options : null,
      correctOption: requestedType === "mcq" ? correctKey : null,
      numericalAnswer: String(T),
      numericalUnit: "s",
      solutionSteps: [
        { step: "با تقریب $\\sin\\theta \\approx \\theta$، معادله دیفرانسیل حرکت به صورت زیر درمی‌آید:", math: "\\frac{d^2\\theta}{dt^2} + \\frac{g}{L}\\theta = 0" },
        { step: "تعیین بسامد زاویه‌ای و دوره تناوب:", math: `\\omega = \\sqrt{\\frac{g}{L}}, \\quad T = 2\\pi\\sqrt{\\frac{${L}}{10}} = ${T}\\,\\mathrm{s}` },
      ],
      alternativeMethodFa: "می‌توان با تحلیل ابعادی حدس زد $T = C L^a g^b$ که نتیجه می‌دهد $a=1/2, b=-1/2$ و با معادله حرکت ثابت $C=2\\pi$ تعیین می‌شود.",
      formulasUsed: ["T = 2\\pi\\sqrt{\\frac{L}{g}}", "\\ddot{\\theta} + \\omega^2\\theta = 0"],
      keyTipsFa: "در المپیاد اگر زاویه اولیه بزرگ باشد، تقریب اول دوره تناوب $T \\approx T_0\\left(1 + \\frac{\\theta_0^2}{16}\\right)$ است.",
      fingerprint: makeFingerprint("shm-oscillations", stemFa, salt),
      sourceRef: "موتور تولید سؤال پارامتریک — حرکت هماهنگ ساده",
      isAiGenerated: true,
    };
  }

  if (slug === "coulomb-field") {
    const q1 = randInt(2, 9);
    const q2 = randInt(2, 9);
    const r = round2(randInt(1, 5) / 10);
    const F = round2((9e9 * q1 * 1e-6 * q2 * 1e-6) / (r * r));
    const stemFa = `دو بار نقطه‌ای $q_1 = ${q1}\\,\\mu\\mathrm{C}$ و $q_2 = ${q2}\\,\\mu\\mathrm{C}$ در خلأ در فاصله $r = ${r}\\,\\mathrm{m}$ از یکدیگر قرار دارند. بزرگی نیروی الکتریکی بین آن دو چند نیوتن است؟ ($k = 9 \\times 10^9\\,\\mathrm{N\\cdot m^2/C^2}$)`;
    const { options, correctKey } = buildMcqOptions(F, "N");
    return {
      topicSlug: "coulomb-field",
      questionType: requestedType,
      difficulty,
      isHallidayInspired: true,
      stemFa,
      formulaHintLatex: "F = k\\frac{|q_1 q_2|}{r^2}",
      options: requestedType === "mcq" ? options : null,
      correctOption: requestedType === "mcq" ? correctKey : null,
      numericalAnswer: String(F),
      numericalUnit: "N",
      solutionSteps: [
        { step: "تبدیل یکای میکروکولن به کولن:", math: `q_1 = ${q1}\\times 10^{-6}\\,\\mathrm{C}, \\quad q_2 = ${q2}\\times 10^{-6}\\,\\mathrm{C}` },
        { step: "جایگذاری در قانون کولن:", math: `F = 9\\times 10^9 \\times \\frac{${q1}\\times ${q2}\\times 10^{-12}}{(${r})^2} = ${F}\\,\\mathrm{N}` },
      ],
      alternativeMethodFa: "می‌توان ابتدا میدان الکتریکی بار اول را در محل بار دوم حساب کرد ($E_1 = kq_1/r^2$) و سپس $F = q_2 E_1$ را به‌دست آورد.",
      formulasUsed: ["F = \\frac{1}{4\\pi\\varepsilon_0}\\frac{|q_1 q_2|}{r^2}", "E = \\frac{F}{q}"],
      keyTipsFa: "فراموش نکنید توان $10^{-6} \\times 10^{-6} = 10^{-12}$ با $10^9$ ساده شده و $10^{-3}$ باقی می‌گذارد.",
      fingerprint: makeFingerprint("coulomb-field", stemFa, salt),
      sourceRef: "موتور تولید سؤال پارامتریک — قانون کولن",
      isAiGenerated: true,
    };
  }

  if (slug === "dc-circuits") {
    const r1 = randInt(3, 12);
    const r2 = randInt(3, 12);
    const v = randInt(12, 36);
    const req = round2((r1 * r2) / (r1 + r2));
    const current = round2(v / req);
    const stemFa = `دو مقاومت $R_1 = ${r1}\\,\\Omega$ و $R_2 = ${r2}\\,\\Omega$ به‌صورت موازی به باتری ایده‌آل با ولتاژ $V = ${v}\\,\\mathrm{V}$ متصل شده‌اند. جریان کل خروجی از باتری چند آمپر است؟`;
    const { options, correctKey } = buildMcqOptions(current, "A");
    return {
      topicSlug: "dc-circuits",
      questionType: requestedType,
      difficulty,
      isHallidayInspired: true,
      stemFa,
      formulaHintLatex: "\\frac{1}{R_{\\text{eq}}} = \\frac{1}{R_1} + \\frac{1}{R_2}, \\quad I = \\frac{V}{R_{\\text{eq}}}",
      options: requestedType === "mcq" ? options : null,
      correctOption: requestedType === "mcq" ? correctKey : null,
      numericalAnswer: String(current),
      numericalUnit: "A",
      solutionSteps: [
        { step: "محاسبه مقاومت معادل دو مقاومت موازی:", math: `R_{\\text{eq}} = \\frac{${r1}\\times ${r2}}{${r1}+${r2}} = ${req}\\,\\Omega` },
        { step: "محاسبه جریان کل با قانون اهم:", math: `I = \\frac{V}{R_{\\text{eq}}} = \\frac{${v}}{${req}} = ${current}\\,\\mathrm{A}` },
      ],
      alternativeMethodFa: "می‌توان جریان هر شاخه را جداگانه محاسبه و با قانون جریان کیرشهف (KCL) جمع کرد: $I = V/R_1 + V/R_2 = ${round2(v/r1)} + ${round2(v/r2)} = ${current}\\,\\mathrm{A}$.",
      formulasUsed: ["V = IR", "I = I_1 + I_2"],
      keyTipsFa: "در اتصال موازی، مقاومت معادل همواره از کوچک‌ترین مقاومت مدار کوچک‌تر است.",
      fingerprint: makeFingerprint("dc-circuits", stemFa, salt),
      sourceRef: "موتور تولید سؤال پارامتریک — مدارهای الکتریکی",
      isAiGenerated: true,
    };
  }

  if (slug === "math-derivatives") {
    const a = randInt(2, 6);
    const b = randInt(1, 5);
    const t = randInt(1, 4);
    const acc = 6 * a * t + 2 * b;
    const stemFa = `معادله مکان متحرکی در دستگاه SI به صورت $x(t) = ${a}t^3 + ${b}t^2 - 4t + 2$ است. شتاب لحظه‌ای متحرک در لحظه $t = ${t}\\,\\mathrm{s}$ چند متر بر مجذور ثانیه است؟`;
    const { options, correctKey } = buildMcqOptions(acc, "m/s^2");
    return {
      topicSlug: "math-derivatives",
      questionType: requestedType,
      difficulty,
      isHallidayInspired: true,
      stemFa,
      formulaHintLatex: "a(t) = \\frac{d^2 x}{dt^2}",
      options: requestedType === "mcq" ? options : null,
      correctOption: requestedType === "mcq" ? correctKey : null,
      numericalAnswer: String(acc),
      numericalUnit: "m/s^2",
      solutionSteps: [
        { step: "مشتق اول مکان نسبت به زمان (تابع سرعت):", math: `v(t) = \\frac{dx}{dt} = ${3 * a}t^2 + ${2 * b}t - 4` },
        { step: "مشتق دوم مکان نسبت به زمان (تابع شتاب):", math: `a(t) = \\frac{dv}{dt} = ${6 * a}t + ${2 * b}` },
        { step: `جایگذاری $t = ${t}\\,\\mathrm{s}$:`, math: `a(${t}) = ${6 * a}(${t}) + ${2 * b} = ${acc}\\,\\mathrm{m/s^2}` },
      ],
      alternativeMethodFa: "می‌توان تغییرات سرعت را در بازه بسیار کوچک $[t, t+\\Delta t]$ محاسبه کرده و با حدگیری $\\Delta t \\to 0$ همین نتیجه را به دست آورد.",
      formulasUsed: ["v = \\frac{dx}{dt}", "a = \\frac{dv}{dt} = \\frac{d^2 x}{dt^2}"],
      keyTipsFa: "جملات ثابت و خطی مکان در مشتق دوم حذف می‌شوند و تأثیری روی شتاب ندارند.",
      fingerprint: makeFingerprint("math-derivatives", stemFa, salt),
      sourceRef: "آکادمی ریاضیات فیزیک — کاربرد مشتق در حرکت‌شناسی",
      isAiGenerated: true,
    };
  }

  if (slug === "math-integrals") {
    const k = randInt(2, 8);
    const x0 = randInt(1, 3);
    const x1 = x0 + randInt(2, 4);
    const work = round2((k / 3) * (x1 ** 3 - x0 ** 3));
    const stemFa = `نیروی متغیری در راستای محور $x$ به صورت $F(x) = ${k}x^2$ (برحسب نیوتن) به ذره‌ای وارد می‌شود. کار انجام‌شده توسط این نیرو هنگام جابه‌جایی ذره از $x = ${x0}\\,\\mathrm{m}$ تا $x = ${x1}\\,\\mathrm{m}$ چند ژول است؟`;
    const { options, correctKey } = buildMcqOptions(work, "J");
    return {
      topicSlug: "math-integrals",
      questionType: requestedType,
      difficulty,
      isHallidayInspired: true,
      stemFa,
      formulaHintLatex: "W = \\int_{x_1}^{x_2} F(x)\\,dx",
      options: requestedType === "mcq" ? options : null,
      correctOption: requestedType === "mcq" ? correctKey : null,
      numericalAnswer: String(work),
      numericalUnit: "J",
      solutionSteps: [
        { step: "نوشتن انتگرال معین کار نیروی متغیر:", math: `W = \\int_{${x0}}^{${x1}} ${k}x^2\\,dx` },
        { step: "یافتن تابع اولیه و اعمال قضیه اساسی حسابان:", math: `W = \\left[\\frac{${k}}{3}x^3\\right]_{${x0}}^{${x1}} = \\frac{${k}}{3}(${x1}^3 - ${x0}^3) = ${work}\\,\\mathrm{J}` },
      ],
      alternativeMethodFa: "می‌توان با تقریب عددی سیمپسون (که برای سهمی درجه ۲ دقیق است!) مساحت زیر نمودار $F(x)$ را بدون انتگرال‌گیری به دست آورد.",
      formulasUsed: ["W = \\int F(x)\\,dx", "\\int x^n\\,dx = \\frac{x^{n+1}}{n+1}"],
      keyTipsFa: "یکای ضریب $k$ در $F=kx^2$ برابر $\\mathrm{N/m^2}$ است؛ پس $kx^3$ دقیقاً یکای $\\mathrm{N\\cdot m = J}$ دارد.",
      fingerprint: makeFingerprint("math-integrals", stemFa, salt),
      sourceRef: "آکادمی ریاضیات فیزیک — کاربرد انتگرال در کار",
      isAiGenerated: true,
    };
  }

  // Fallback general kinematics / physics template
  const v0 = randInt(5, 20);
  const a = randInt(2, 6);
  const t = randInt(3, 8);
  const d = round2(v0 * t + 0.5 * a * t * t);
  const stemFa = `متحرکی با سرعت اولیه $v_0 = ${v0}\\,\\mathrm{m/s}$ و شتاب ثابت $a = ${a}\\,\\mathrm{m/s^2}$ روی خط راست شروع به حرکت می‌کند. جابه‌جایی آن پس از $t = ${t}\\,\\mathrm{s}$ چند متر است؟`;
  const { options, correctKey } = buildMcqOptions(d, "m");
  return {
    topicSlug: slug === "all" ? "kinematics-1d" : slug,
    questionType: requestedType,
    difficulty,
    isHallidayInspired: true,
    stemFa,
    formulaHintLatex: "\\Delta x = v_0 t + \\frac{1}{2}at^2",
    options: requestedType === "mcq" ? options : null,
    correctOption: requestedType === "mcq" ? correctKey : null,
    numericalAnswer: String(d),
    numericalUnit: "m",
    solutionSteps: [
      { step: "شناسایی داده‌ها در حرکت با شتاب ثابت:", math: `v_0 = ${v0}\\,\\mathrm{m/s}, \\quad a = ${a}\\,\\mathrm{m/s^2}, \\quad t = ${t}\\,\\mathrm{s}` },
      { step: "اعمال معادله مکان-زمان:", math: `\\Delta x = (${v0})(${t}) + \\frac{1}{2}(${a})(${t})^2 = ${v0 * t} + ${round2(0.5 * a * t * t)} = ${d}\\,\\mathrm{m}` },
    ],
    alternativeMethodFa: "می‌توان سرعت نهایی $v = v_0 + at = ${v0 + a * t}\\,\\mathrm{m/s}$ را یافته و مساحت ذوزنقه نمودار $v-t$ را حساب کرد: $\\Delta x = \\frac{v_0+v}{2}t = ${d}\\,\\mathrm{m}$.",
    formulasUsed: ["\\Delta x = v_0 t + \\frac{1}{2}at^2", "v = v_0 + at"],
    keyTipsFa: "همواره نمودار سرعت-زمان ($v-t$) را برای بررسی سریع‌تر مساحت و شیب در ذهن ترسیم کنید.",
    fingerprint: makeFingerprint("kinematics-1d", stemFa, salt),
    sourceRef: "موتور تولید سؤال پارامتریک — حرکت‌شناسی یک‌بعدی",
    isAiGenerated: true,
  };
}
