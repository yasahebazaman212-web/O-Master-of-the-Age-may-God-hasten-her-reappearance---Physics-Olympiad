import Link from "next/link";
import { Trophy, Timer, CheckSquare, Bot, CheckCircle2 } from "lucide-react";
import { db } from "@/db";
import { exams } from "@/db/schema";
import { eq } from "drizzle-orm";

export const dynamic = "force-static";

export default async function Stage2Page() {
  let stage2Exam: any = null;
  try {
    const [res] = await db.select().from(exams).where(eq(exams.slug, "mock-stage-2")).limit(1);
    stage2Exam = res;
  } catch (err) {
    console.warn("DB unavailable during build, using fallback:", err);
  }

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="academy-card rounded-3xl p-6 sm:p-8 bg-gradient-to-l from-indigo-500/15 via-transparent to-amber-500/10 border-indigo-500/30 space-y-4">
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-500/20 text-indigo-700 dark:text-indigo-300 text-xs font-bold">
          <Trophy className="w-4 h-4 text-amber-400" /> آمادگی المپیاد فیزیک ایران — مرحله دوم
        </span>
        <h1 className="text-2xl sm:text-3xl font-extrabold">
          ایستگاه تخصصی المپیاد مرحله دوم (تشریحی و اثباتی)
        </h1>
        <p className="text-sm text-[var(--text-secondary)] max-w-2xl leading-7">
          در مرحله دوم، صرفاً پاسخ نهایی کافی نیست؛ مدل‌سازی دقیق فیزیکی، تقریب‌های مجاز (تیلور و زاویه کوچک)، استفاده صحیح از حسابان و نوشتن استدلال شفاف نمره می‌سازد.
        </p>
        <div className="flex flex-wrap gap-3">
          <Link
            href={stage2Exam ? `/exams/${stage2Exam.id}` : "/exams"}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs sm:text-sm"
          >
            <Timer className="w-4 h-4" /> شروع شبیه‌ساز مرحله دوم
          </Link>
          <Link
            href="/grader"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-xs sm:text-sm font-semibold"
          >
            <CheckSquare className="w-4 h-4 text-rose-500" /> تصحیح راه‌حل تشریحی
          </Link>
          <Link
            href="/tutor"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-xs sm:text-sm font-semibold"
          >
            <Bot className="w-4 h-4 text-cyan-500" /> مشورت با مربی المپیاد
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {[
          {
            title: "تکنیک‌های طلایی مرحله دوم",
            items: [
              "انتخاب دستگاه مرکز جرم (CM) در برخوردها و نوسانات",
              "روش انرژی و مشتق‌گیری زمانی برای یافتن دوره تناوب",
              "استفاده از مختصات قطبی و تقارن‌های الکترواستاتیکی",
              "تحلیل عدم قطعیت و خطی‌سازی نمودارهای بخش عملی",
            ],
          },
          {
            title: "الگوی نمره‌دهی تشریحی",
            items: [
              "تعریف شفاف متغیرها و رسم نمودار جسم آزاد",
              "بیان دقیق فرضیات و دلیل تقریب‌های استفاده‌شده",
              "محاسبه پارامتریک تا خط آخر پیش از جایگذاری عددی",
              "ذکر یکای SI و تفسیر فیزیکی علامت/حدود پاسخ",
            ],
          },
        ].map((card) => (
          <div key={card.title} className="academy-card rounded-2xl p-5 space-y-3">
            <h2 className="font-bold text-sm">{card.title}</h2>
            <ul className="space-y-2 text-xs text-[var(--text-secondary)]">
              {card.items.map((it) => (
                <li key={it} className="flex items-start gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-indigo-500 shrink-0 mt-0.5" />
                  <span>{it}</span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
}
