import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function toPersianDigits(val: string | number): string {
  const digits = ["۰", "۱", "۲", "۳", "۴", "۵", "۶", "۷", "۸", "۹"];
  return String(val).replace(/\d/g, (d) => digits[Number(d)]);
}

export function toEnglishDigits(val: string): string {
  return val
    .replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)));
}

export const DIFFICULTY_LABELS: Record<number, { label: string; badgeClass: string }> = {
  1: { label: "سطح ۱: مقدماتی", badgeClass: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30" },
  2: { label: "سطح ۲: پایه", badgeClass: "bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/30" },
  3: { label: "سطح ۳: متوسط", badgeClass: "bg-blue-500/15 text-blue-700 dark:text-blue-300 border-blue-500/30" },
  4: { label: "سطح ۴: پیشرفته", badgeClass: "bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border-indigo-500/30" },
  5: { label: "سطح ۵: المپیادی", badgeClass: "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30" },
  6: { label: "سطح ۶: بسیار دشوار", badgeClass: "bg-orange-500/15 text-orange-700 dark:text-orange-300 border-orange-500/30" },
  7: { label: "سطح ۷: مرحله دوم و فراتر", badgeClass: "bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30" },
};

export const QUESTION_TYPE_LABELS: Record<string, string> = {
  mcq: "چهارگزینه‌ای",
  descriptive: "تشریحی",
  computational: "محاسباتی",
  conceptual: "مفهومی",
  proof: "اثباتی",
  hybrid: "ترکیبی",
  analytical: "تحلیلی",
  multistep: "چندمرحله‌ای",
  creative: "خلاقانه المپیادی",
};

export const EXAM_TYPE_LABELS: Record<string, string> = {
  placement: "تعیین سطح اولیه",
  daily: "آزمون روزانه",
  weekly: "آزمون هفتگی",
  chapter: "جامع فصل",
  stage1: "شبیه‌ساز مرحله اول",
  stage2: "شبیه‌ساز مرحله دوم",
  advanced: "سطح پیشرفته",
};

export const PERSONAS = [
  {
    id: "physics_prof",
    title: "استاد فیزیک",
    subtitle: "آموزش مفهومی تمام مباحث از صفر تا پیشرفته",
    color: "from-blue-600 to-cyan-500",
  },
  {
    id: "halliday_prof",
    title: "استاد هالیدی",
    subtitle: "تدریس ساختارمند با چارچوب علمی هالیدی",
    color: "from-indigo-600 to-blue-500",
  },
  {
    id: "math_prof",
    title: "استاد ریاضیات",
    subtitle: "جبر، مثلثات، مشتق، انتگرال و معادلات دیفرانسیل",
    color: "from-cyan-600 to-teal-500",
  },
  {
    id: "olympiad_coach",
    title: "مربی المپیاد",
    subtitle: "تفکر خلاقانه، شهود فیزیکی و راهنمایی بدون لو دادن جواب",
    color: "from-amber-500 to-orange-500",
  },
  {
    id: "question_designer",
    title: "طراح سؤال",
    subtitle: "طراحی مسائل جدید، غیرتکراری و استاندارد المپیاد",
    color: "from-violet-600 to-indigo-500",
  },
  {
    id: "smart_grader",
    title: "مصحح هوشمند",
    subtitle: "تحلیل خط‌به‌خط پاسخ، تشخیص خطاهای ریاضی و یکاها",
    color: "from-rose-600 to-pink-500",
  },
  {
    id: "scientific_analyst",
    title: "تحلیلگر علمی",
    subtitle: "بررسی ابعادی، راه‌حل جایگزین و کنترل صحت فرمول‌ها",
    color: "from-emerald-600 to-teal-500",
  },
  {
    id: "planner",
    title: "برنامه‌ریز",
    subtitle: "طراحی برنامه روزانه و مرور هدفمند بر اساس عملکرد",
    color: "from-sky-600 to-blue-600",
  },
] as const;

export const HALLIDAY_STAGES = [
  { stage: 1, title: "مرحله اول: آموزش پایه و مفهومی" },
  { stage: 2, title: "مرحله دوم: مسائل مقدماتی هالیدی" },
  { stage: 3, title: "مرحله سوم: مسائل متوسط و پیشرفته هالیدی" },
  { stage: 4, title: "مرحله چهارم: مسائل ترکیبی و خلاقانه" },
  { stage: 5, title: "مرحله پنجم: مسائل سطح المپیاد" },
];

export const ACADEMY_SECTIONS = [
  {
    id: 1,
    title: "آموزش فیزیک",
    description: "مسیر جامع آموزش مفهومی از پایه یازدهم تا المپیاد",
    href: "/learn",
    icon: "BookOpen",
    accent: "text-blue-600 dark:text-blue-400 bg-blue-500/10",
  },
  {
    id: 2,
    title: "آموزش مکانیک",
    description: "حرکت‌شناسی، نیوتن، انرژی، تکانه، دوران، گرانش و نوسان",
    href: "/learn/mechanics",
    icon: "Orbit",
    accent: "text-cyan-600 dark:text-cyan-400 bg-cyan-500/10",
  },
  {
    id: 3,
    title: "آموزش الکتریسیته و مغناطیس",
    description: "کولن، گاوس، پتانسیل، خازن، مدارها و القای الکترومغناطیسی",
    href: "/learn/em",
    icon: "Zap",
    accent: "text-amber-600 dark:text-amber-400 bg-amber-500/10",
  },
  {
    id: 4,
    title: "آموزش سایر مباحث فیزیک",
    description: "ترمودینامیک، امواج و صوت، اپتیک و فیزیک نوین",
    href: "/learn/other",
    icon: "Waves",
    accent: "text-teal-600 dark:text-teal-400 bg-teal-500/10",
  },
  {
    id: 5,
    title: "آکادمی ریاضیات فیزیک",
    description: "۱۰ فصل کامل از جبر تا مشتق، انتگرال و معادلات دیفرانسیل",
    href: "/math",
    icon: "Sigma",
    accent: "text-indigo-600 dark:text-indigo-400 bg-indigo-500/10",
  },
  {
    id: 6,
    title: "آموزش هالیدی",
    description: "نردبان ۵ مرحله‌ای یادگیری با چارچوب و تطبیق المپیادی هالیدی",
    href: "/halliday",
    icon: "Library",
    accent: "text-blue-700 dark:text-sky-300 bg-sky-500/10",
  },
  {
    id: 7,
    title: "بانک سؤالات نامحدود",
    description: "تولید پویای مسائل غیرتکراری در ۷ سطح و ۹ نوع سؤال",
    href: "/questions",
    icon: "Database",
    accent: "text-violet-600 dark:text-violet-400 bg-violet-500/10",
  },
  {
    id: 8,
    title: "حل مسائل و تمرین",
    description: "تمرین مرحله‌به‌مرحله با راهنمایی هوشمند و راه‌حل جایگزین",
    href: "/practice",
    icon: "PenTool",
    accent: "text-emerald-600 dark:text-emerald-400 bg-emerald-500/10",
  },
  {
    id: 9,
    title: "معلم خصوصی هوش مصنوعی",
    description: "گفت‌وگو با PHYSICS AI در ۸ شخصیت آموزشی تخصصی",
    href: "/tutor",
    icon: "Bot",
    accent: "text-cyan-700 dark:text-cyan-300 bg-cyan-500/15",
  },
  {
    id: 10,
    title: "تصحیح و تحلیل پاسخ",
    description: "تشخیص جداگانه خطاهای ریاضی، فیزیکی، فرمول و یکاها",
    href: "/grader",
    icon: "CheckSquare",
    accent: "text-rose-600 dark:text-rose-400 bg-rose-500/10",
  },
  {
    id: 11,
    title: "آزمون‌های آزمایشی",
    description: "آزمون‌های تعیین سطح، روزانه، هفتگی و فصل‌به‌فصل زمان‌دار",
    href: "/exams",
    icon: "Timer",
    accent: "text-orange-600 dark:text-orange-400 bg-orange-500/10",
  },
  {
    id: 12,
    title: "المپیاد مرحله اول",
    description: "تسلط بر تست‌های مفهومی، تحلیلی و سریع مرحله اول",
    href: "/olympiad/stage1",
    icon: "Award",
    accent: "text-amber-600 dark:text-amber-400 bg-amber-500/15",
  },
  {
    id: 13,
    title: "المپیاد مرحله دوم",
    description: "مسائل تشریحی، اثباتی و چندمرحله‌ای سطح بالا",
    href: "/olympiad/stage2",
    icon: "Trophy",
    accent: "text-yellow-600 dark:text-yellow-400 bg-yellow-500/15",
  },
  {
    id: 14,
    title: "آزمایشگاه مجازی",
    description: "۱۱ شبیه‌ساز تعاملی مکانیک، مدار، میدان، موج و اپتیک",
    href: "/lab",
    icon: "FlaskConical",
    accent: "text-teal-600 dark:text-teal-300 bg-teal-500/10",
  },
  {
    id: 15,
    title: "ماشین‌حساب علمی",
    description: "حل معادلات، تبدیل یکا، بردار، نمودار حرکت و عدم قطعیت",
    href: "/tools",
    icon: "Calculator",
    accent: "text-slate-700 dark:text-slate-300 bg-slate-500/10",
  },
  {
    id: 16,
    title: "فرمول‌نامه فیزیک",
    description: "مرجع قابل جست‌وجوی روابط با LaTeX، اثبات و ابعاد",
    href: "/formulas",
    icon: "FileCode2",
    accent: "text-blue-600 dark:text-blue-400 bg-blue-500/10",
  },
  {
    id: 17,
    title: "برنامه‌ریز مطالعاتی",
    description: "برنامه روزانه هوشمند منطبق بر زمان آزاد و نقاط ضعف",
    href: "/planner",
    icon: "CalendarCheck",
    accent: "text-emerald-600 dark:text-emerald-400 bg-emerald-500/10",
  },
  {
    id: 18,
    title: "گزارش پیشرفت و کارنامه",
    description: "تحلیل درصد تسلط، روند روزانه و نقشه نقاط ضعف و قوت",
    href: "/analytics",
    icon: "BarChart3",
    accent: "text-indigo-600 dark:text-indigo-400 bg-indigo-500/10",
  },
  {
    id: 19,
    title: "منابع و کتابخانه آموزشی",
    description: "مدیریت پایگاه دانش RAG، منابع هالیدی و جزوات علمی",
    href: "/library",
    icon: "FolderKanban",
    accent: "text-purple-600 dark:text-purple-400 bg-purple-500/10",
  },
  {
    id: 20,
    title: "تنظیمات و پروفایل",
    description: "مدیریت حساب، سطح پایه، اهداف و وضعیت موتور هوش مصنوعی",
    href: "/profile",
    icon: "Settings",
    accent: "text-slate-600 dark:text-slate-300 bg-slate-500/15",
  },
] as const;
