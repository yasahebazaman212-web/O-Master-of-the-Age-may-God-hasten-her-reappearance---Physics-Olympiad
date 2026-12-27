import Link from "next/link";
import { Award, Timer, Database, Sparkles, CheckCircle2 } from "lucide-react";
import { db } from "@/db";
import { exams } from "@/db/schema";
import { eq } from "drizzle-orm";

export const dynamic = "force-static";

export default async function Stage1Page() {
  let stage1Exam: any = null;
  try {
    const [res] = await db.select().from(exams).where(eq(exams.slug, "mock-stage-1")).limit(1);
    stage1Exam = res;
  } catch (err) {
    console.warn("DB unavailable during build, using fallback:", err);
  }

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="academy-card rounded-3xl p-6 sm:p-8 bg-gradient-to-l from-amber-500/15 via-transparent to-blue-500/10 border-amber-500/30 space-y-4">
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/20 text-amber-700 dark:text-amber-300 text-xs font-bold">
          <Award className="w-4 h-4" /> آمادگی المپیاد فیزیک ایران — مرحله اول
        </span>
        <h1 className="text-2xl sm:text-3xl font-extrabold">
          ایستگاه تخصصی المپیاد مرحله اول
        </h1>
        <p className="text-sm text-[var(--text-secondary)] max-w-2xl leading-7">
          در مرحله اول، سرعت تشخیص مفهوم، تحلیل ابعادی، بررسی حالات حدی و مهارت حل تست‌های تحلیلی و چندگزینه‌ای تعیین‌کننده قبولی است.
        </p>
        <div className="flex flex-wrap gap-3">
          <Link
            href={stage1Exam ? `/exams/${stage1Exam.id}` : "/exams"}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-xs sm:text-sm"
          >
            <Timer className="w-4 h-4" /> شروع شبیه‌ساز مرحله اول
          </Link>
          <Link
            href="/questions"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-xs sm:text-sm font-semibold"
          >
            <Database className="w-4 h-4 text-blue-500" /> بانک تست‌های سطح ۳ تا ۵
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[
          {
            title: "مهارت‌های کلیدی مرحله اول",
            items: ["تحلیل ابعادی سریع گزینه‌ها", "تست حالات حدی (۰ و ∞)", "حل سریع با نمودارها", "تشخیص تله‌های اصطکاک و نیرو"],
          },
          {
            title: "بودجه‌بندی پیشنهادی",
            items: ["مکانیک کلاسیک (حدود ۴۵–۵۰٪)", "الکتریسیته و مغناطیس", "ترمودینامیک و امواج", "اپتیک و نورشناسی هندسی"],
          },
          {
            title: "برنامه عملی ۷ روزه",
            items: ["روزانه ۲ آزمون سریع", "تحلیل کامل اشتباهات در مصحح هوشمند", "مرور فرمول‌نامه و اثبات‌های مهم", "تولید سؤال مشابه برای مباحث ضعیف"],
          },
        ].map((card) => (
          <div key={card.title} className="academy-card rounded-2xl p-5 space-y-3">
            <h2 className="font-bold text-sm flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-amber-500" /> {card.title}
            </h2>
            <ul className="space-y-2 text-xs text-[var(--text-secondary)]">
              {card.items.map((it) => (
                <li key={it} className="flex items-start gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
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
