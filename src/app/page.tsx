import React from "react";
import Link from "next/link";
import { db } from "@/db";
import {
  curriculumTopics,
  lessons,
  questions,
  knowledgeSources,
  exams,
} from "@/db/schema";
import { count } from "drizzle-orm";
import { ACADEMY_SECTIONS, toPersianDigits } from "@/lib/utils";
import { IconByName } from "@/components/ui/IconByName";
import { getAiEngineStatus } from "@/lib/ai-engine";
import {
  ArrowLeft,
  Sparkles,
  Bot,
  FlaskConical,
  Database,
  Play,
  ShieldCheck,
  AlertTriangle,
  BookOpenCheck,
} from "lucide-react";

export const dynamic = "force-static";
export default async function Home() {

  let topicCount = { value: 0 }, lessonCount = { value: 0 }, qCount = { value: 0 }, ksCount = { value: 0 }, examCount = { value: 0 };
  try {
    const [t, l, q, k, e] = await Promise.all([
      db.select({ value: count() }).from(curriculumTopics),
      db.select({ value: count() }).from(lessons),
      db.select({ value: count() }).from(questions),
      db.select({ value: count() }).from(knowledgeSources),
      db.select({ value: count() }).from(exams),
    ]);
    topicCount = t[0] ?? topicCount;
    lessonCount = l[0] ?? lessonCount;
    qCount = q[0] ?? qCount;
    ksCount = k[0] ?? ksCount;
    examCount = e[0] ?? examCount;
  } catch (err) {
    console.warn("DB unavailable during build, using fallback counts:", err);
  }

  const aiStatus = getAiEngineStatus();

  return (
    <div className="max-w-7xl mx-auto space-y-8">
      {/* Hero Banner */}
      <section className="relative overflow-hidden rounded-3xl border border-blue-500/20 bg-[#080f1e] text-white shadow-xl">
        <img
          src="/images/hero-banner.png"
          alt="Physics Olympiad AI Scientific Banner"
          className="absolute inset-0 w-full h-full object-cover opacity-55"
        />
        <div className="absolute inset-0 bg-gradient-to-l from-[#071022]/95 via-[#071022]/80 to-[#071022]/45" />

        <div className="relative z-10 p-6 sm:p-8 lg:p-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="space-y-4 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold bg-cyan-500/15 border border-cyan-400/30 text-cyan-200">
                <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                به نام خدا که عالم است و آگاه — پایه یازدهم تا المپیاد جهانی
              </span>
              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-medium border ${
                  aiStatus.connected
                    ? "bg-emerald-500/15 border-emerald-400/35 text-emerald-200"
                    : "bg-amber-500/15 border-amber-400/35 text-amber-200"
                }`}
              >
                {aiStatus.connected ? (
                  <ShieldCheck className="w-3.5 h-3.5" />
                ) : (
                  <AlertTriangle className="w-3.5 h-3.5" />
                )}
                {aiStatus.connected ? "API زنده متصل" : "موتور علمی داخلی + RAG (شفاف)"}
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold leading-snug tracking-tight">
              Physics Olympiad AI
              <span className="block text-transparent bg-clip-text bg-gradient-to-l from-cyan-300 via-blue-300 to-amber-300 mt-1">
                آکادمی هوشمند المپیاد فیزیک
              </span>
            </h1>

            <p className="text-sm sm:text-base text-slate-200/90 leading-relaxed max-w-xl">
              آموزش عمیق از صفر تا سطح المپیاد فیزیک ایران بر پایه چارچوب علمی{" "}
              <strong className="text-cyan-300">Halliday, Resnick &amp; Walker</strong>، آکادمی ۱۰ فصلی ریاضیات فیزیک،
              بانک سؤال پویا و نامحدود، تصحیح هوشمند، آزمون‌های شبیه‌ساز و ۱۱ آزمایشگاه مجازی تعاملی.
            </p>

            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <Link
                href="/lessons/kinematics-1d-halliday-core"
                className="inline-flex items-center gap-2 px-4 sm:px-5 py-2.5 rounded-xl bg-gradient-to-l from-blue-600 to-cyan-500 hover:from-blue-500 hover:to-cyan-400 text-white text-xs sm:text-sm font-bold shadow-lg shadow-blue-900/40 transition-all"
              >
                <Play className="w-4 h-4 fill-current" />
                ادامه مطالعه از آخرین نقطه
              </Link>
              <Link
                href="/tutor"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/20 text-white text-xs sm:text-sm font-semibold backdrop-blur-xs transition-all"
              >
                <Bot className="w-4 h-4 text-cyan-300" />
                معلم خصوصی PHYSICS AI
              </Link>
              <Link
                href="/questions"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/35 text-amber-200 text-xs sm:text-sm font-semibold transition-all"
              >
                <Database className="w-4 h-4" />
                تولید سؤال جدید
              </Link>
            </div>
          </div>

          {/* Live PostgreSQL Stats Card */}
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-2 gap-2.5 sm:gap-3 shrink-0 lg:w-72">
            {[
              { label: "سرفصل علمی", value: topicCount.value, accent: "text-cyan-300" },
              { label: "درس ساختارمند", value: lessonCount.value, accent: "text-blue-300" },
              { label: "سؤال بانک فعال", value: qCount.value, accent: "text-amber-300" },
              { label: "آزمون و منبع RAG", value: examCount.value + ksCount.value, accent: "text-emerald-300" },
            ].map((stat) => (
              <div
                key={stat.label}
                className="rounded-2xl bg-slate-900/70 backdrop-blur-sm border border-white/10 p-3.5 text-center"
              >
                <div className={`text-xl sm:text-2xl font-extrabold tabular-nums ${stat.accent}`}>
                  {toPersianDigits(stat.value)}
                </div>
                <div className="text-[11px] text-slate-300 mt-0.5">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* IMMEDIATELY BELOW: بخش‌های آکادمی (All 20 Ordered Cards) */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight flex items-center gap-2">
              <span className="w-1.5 h-6 rounded-full bg-gradient-to-b from-blue-600 to-cyan-400" />
              بخش‌های آکادمی
            </h2>
            <p className="text-xs sm:text-sm text-[var(--text-muted)] mt-1">
              دسترسی مستقیم به تمام ۲۰ بخش تخصصی آموزش، تمرین، آزمون، آزمایشگاه مجازی و هوش مصنوعی
            </p>
          </div>
          <span className="text-xs font-medium text-[var(--text-muted)] tabular-nums">
            {toPersianDigits(20)} بخش فعال و یکپارچه
          </span>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-4">
          {ACADEMY_SECTIONS.map((section, idx) => (
            <Link
              key={section.id}
              href={section.href}
              style={{ animationDelay: `${Math.min(idx * 22, 320)}ms` }}
              className="academy-card animate-fade-in-up group rounded-2xl p-3.5 sm:p-4 flex flex-col justify-between gap-3 cursor-pointer"
            >
              <div className="space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${section.accent}`}
                  >
                    <IconByName name={section.icon} className="w-5 h-5" />
                  </div>
                  <span className="text-[11px] font-bold tabular-nums text-[var(--text-muted)] px-2 py-0.5 rounded-full bg-[var(--bg-surface-muted)]">
                    {toPersianDigits(section.id)}
                  </span>
                </div>
                <div>
                  <h3 className="font-bold text-xs sm:text-sm leading-snug text-[var(--text-primary)] group-hover:text-blue-600 dark:group-hover:text-cyan-400 transition-colors">
                    {section.title}
                  </h3>
                  <p className="text-[11px] sm:text-xs text-[var(--text-muted)] leading-relaxed mt-1 line-clamp-2">
                    {section.description}
                  </p>
                </div>
              </div>
              <div className="flex items-center justify-between pt-2 border-t border-[var(--border-subtle)]/70 text-[11px] font-semibold text-blue-600 dark:text-cyan-400">
                <span>ورود به بخش</span>
                <ArrowLeft className="w-3.5 h-3.5 transition-transform group-hover:-translate-x-1" />
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Bottom Featured Panels: Virtual Lab Showcase + Halliday 5-Stage Ladder */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
        <Link
          href="/lab"
          className="academy-card group relative overflow-hidden rounded-3xl min-h-[220px] flex flex-col justify-end p-6 text-white"
        >
          <img
            src="/images/lab-preview.png"
            alt="آزمایشگاه مجازی فیزیک"
            className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#071022]/95 via-[#071022]/60 to-transparent" />
          <div className="relative z-10 space-y-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-teal-500/25 border border-teal-400/35 text-teal-200">
              <FlaskConical className="w-3.5 h-3.5" /> ۱۱ شبیه‌ساز تعاملی زنده
            </span>
            <h3 className="text-lg sm:text-xl font-extrabold">آزمایشگاه مجازی سه‌بعدی و تعاملی فیزیک</h3>
            <p className="text-xs text-slate-200/90 max-w-md">
              پرتابه، سطح شیب‌دار، سقوط آزاد، برخورد، حرکت دایره‌ای، آونگ، مدار الکتریکی، میدان الکتریکی و مغناطیسی، تداخل موج و اپتیک اسنل را زنده آزمایش کنید.
            </p>
          </div>
        </Link>

        <div className="academy-card rounded-3xl p-5 sm:p-6 flex flex-col justify-between gap-4">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-600 dark:text-cyan-400">
              <BookOpenCheck className="w-4 h-4" />
              اصل آموزشی آکادمی: هالیدی پایه است، نه سقف!
            </div>
            <h3 className="text-lg font-extrabold">نردبان ۵ مرحله‌ای افزایش سطح</h3>
            <div className="space-y-2 pt-1">
              {[
                { step: "۱", title: "آموزش پایه و مفهومی (چارچوب هالیدی)" },
                { step: "۲", title: "مسائل مقدماتی الهام‌گرفته از هالیدی" },
                { step: "۳", title: "مسائل متوسط و پیشرفته هالیدی" },
                { step: "۴", title: "مسائل ترکیبی و خلاقانه چندمبحثی" },
                { step: "۵", title: "مسائل ویژه المپیاد مرحله اول و دوم" },
              ].map((st) => (
                <div
                  key={st.step}
                  className="flex items-center gap-3 p-2 rounded-xl bg-[var(--bg-surface-muted)] text-xs font-medium"
                >
                  <span className="w-6 h-6 rounded-lg bg-gradient-to-br from-blue-600 to-cyan-500 text-white text-[11px] font-bold flex items-center justify-center shrink-0">
                    {st.step}
                  </span>
                  <span>{st.title}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              href="/halliday"
              className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold transition-colors"
            >
              ورود به آموزش هالیدی
            </Link>
            <Link
              href="/math"
              className="px-4 py-2 rounded-xl border border-[var(--border-subtle)] hover:border-blue-500 text-xs font-semibold transition-colors"
            >
              ارزیابی پیش‌نیاز ریاضی
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
