"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  CheckCircle2,
  Bot,
  BookOpen,
  Lightbulb,
  AlertTriangle,
  Sparkles,
  Loader2,
  ChevronRight,
  ChevronLeft,
  Award,
  Network,
} from "lucide-react";
import { MathText, MathFormula } from "@/components/ui/MathText";
import { DIFFICULTY_LABELS, HALLIDAY_STAGES, toPersianDigits } from "@/lib/utils";
import type { LessonSections } from "@/db/schema";

interface LessonData {
  id: number;
  slug: string;
  titleFa: string;
  difficulty: number;
  stageIndex: number;
  sourceRef: string;
  estimatedMinutes: number;
  isAiGenerated: boolean;
  sections: LessonSections;
}

const SECTION_TABS = [
  "۱. معرفی مبحث",
  "۲. پیش‌نیازها",
  "۳. آموزش مفهومی",
  "۴. فرمول‌ها و اثبات",
  "۵. مثال حل‌شده",
  "۶. تمرین مرحله‌ای",
  "۷. آزمون پایان درس",
  "۸. خلاصه و نقشه ذهنی",
  "۹. تحلیل نقاط ضعف",
];

export default function LessonReaderPage() {
  const params = useParams<{ slug: string }>();
  const slug = params?.slug;

  const [lesson, setLesson] = useState<LessonData | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState(0);
  const [quizAnswers, setQuizAnswers] = useState<Record<number, number>>({});
  const [quizChecked, setQuizChecked] = useState(false);
  const [revealedHints, setRevealedHints] = useState<Record<number, boolean>>({});
  const [revealedAnswers, setRevealedAnswers] = useState<Record<number, boolean>>({});
  const [saving, setSaving] = useState(false);
  const [saveMsg, setSaveMsg] = useState("");

  useEffect(() => {
    if (!slug) return;
    setLoading(true);
    fetch(`/api/lessons/${encodeURIComponent(slug)}`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.lesson) {
          setLesson(d.lesson);
          if (d.progress?.lastSectionIndex) {
            setActiveTab(d.progress.lastSectionIndex);
          }
        }
      })
      .finally(() => setLoading(false));
  }, [slug]);

  async function saveProgress(score: number, status: "in_progress" | "completed", sectionIdx: number) {
    if (!slug) return;
    setSaving(true);
    setSaveMsg("");
    try {
      const res = await fetch(`/api/lessons/${encodeURIComponent(slug)}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          masteryScore: score,
          status,
          lastSectionIndex: sectionIdx,
          timeSpentMinutes: 10,
        }),
      });
      if (res.ok) {
        setSaveMsg("پیشرفت شما در پایگاه داده ذخیره شد.");
      } else {
        setSaveMsg("برای ذخیره دائمی پیشرفت، از منوی بالا وارد حساب شوید.");
      }
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24 text-sm text-[var(--text-muted)] gap-2">
        <Loader2 className="w-5 h-5 animate-spin text-blue-500" />
        در حال بارگذاری درس ۹‌بخشی...
      </div>
    );
  }

  if (!lesson) {
    return (
      <div className="max-w-xl mx-auto academy-card rounded-2xl p-8 text-center space-y-3 mt-10">
        <div className="font-bold text-lg">درس مورد نظر یافت نشد</div>
        <Link href="/learn" className="text-sm text-blue-500 hover:underline">
          بازگشت به فهرست آموزش فیزیک
        </Link>
      </div>
    );
  }

  const s = lesson.sections;
  const diffInfo = DIFFICULTY_LABELS[lesson.difficulty] ?? DIFFICULTY_LABELS[2];
  const stageInfo = HALLIDAY_STAGES.find((h) => h.stage === lesson.stageIndex);

  return (
    <div className="max-w-5xl mx-auto space-y-5">
      {/* Header Card */}
      <div className="academy-card rounded-3xl p-5 sm:p-6 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Link href="/learn" className="text-xs font-medium text-blue-600 dark:text-cyan-400 hover:underline">
            ← بازگشت به سرفصل‌ها
          </Link>
          <div className="flex flex-wrap items-center gap-2">
            <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${diffInfo.badgeClass}`}>
              {diffInfo.label}
            </span>
            {stageInfo && (
              <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-blue-500/10 text-blue-600 dark:text-cyan-300 border border-blue-500/20">
                مرحله {toPersianDigits(lesson.stageIndex)} هالیدی
              </span>
            )}
            {lesson.isAiGenerated && (
              <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-violet-500/15 text-violet-600 dark:text-violet-300 inline-flex items-center gap-1">
                <Sparkles className="w-3 h-3" /> تولیدشده با PHYSICS AI
              </span>
            )}
          </div>
        </div>

        <h1 className="text-xl sm:text-2xl font-extrabold leading-snug">{lesson.titleFa}</h1>
        <div className="text-xs text-[var(--text-muted)]">منبع علمی: {lesson.sourceRef}</div>

        {/* Section Progress Bar */}
        <div className="pt-2">
          <div className="flex items-center justify-between text-[11px] text-[var(--text-muted)] mb-1">
            <span>بخش {toPersianDigits(activeTab + 1)} از {toPersianDigits(9)}</span>
            <span>{toPersianDigits(Math.round(((activeTab + 1) / 9) * 100))}٪</span>
          </div>
          <div className="h-2 rounded-full bg-[var(--bg-surface-muted)] overflow-hidden">
            <div
              className="h-full bg-gradient-to-l from-blue-600 to-cyan-400 transition-all duration-300"
              style={{ width: `${((activeTab + 1) / 9) * 100}%` }}
            />
          </div>
        </div>
      </div>

      {/* 9-Section Pill Navigation */}
      <div className="flex overflow-x-auto gap-1.5 pb-1">
        {SECTION_TABS.map((label, idx) => (
          <button
            key={label}
            type="button"
            onClick={() => setActiveTab(idx)}
            className={`px-3 py-2 rounded-xl text-xs font-semibold whitespace-nowrap border transition-all cursor-pointer shrink-0 ${
              activeTab === idx
                ? "bg-blue-600 text-white border-blue-600 shadow-sm"
                : "bg-[var(--bg-surface)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:border-blue-500"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Active Section Content */}
      <div className="academy-card rounded-3xl p-5 sm:p-7 space-y-5 min-h-[320px]">
        {activeTab === 0 && (
          <div className="space-y-4">
            <h2 className="text-lg font-extrabold flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-blue-500" /> ۱. معرفی مبحث
            </h2>
            <p className="text-sm sm:text-base leading-8 text-[var(--text-secondary)]">
              <MathText text={s.intro} />
            </p>
          </div>
        )}

        {activeTab === 1 && (
          <div className="space-y-4">
            <h2 className="text-lg font-extrabold">۲. پیش‌نیازها</h2>
            <ul className="space-y-2 pr-5 list-disc text-sm text-[var(--text-secondary)]">
              {s.prerequisites.list.map((p, i) => (
                <li key={i}>
                  <MathText text={p} />
                </li>
              ))}
            </ul>
            <div className="rounded-2xl bg-blue-500/10 border border-blue-500/25 p-4 text-sm">
              <div className="font-bold text-blue-600 dark:text-cyan-400 mb-1">بررسی سریع آمادگی:</div>
              <MathText text={s.prerequisites.quickCheck} />
            </div>
            {s.prerequisites.mathLinkSlug && (
              <Link
                href="/math"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline"
              >
                نیاز به مرور ابزار ریاضی دارید؟ ورود به آکادمی ریاضیات فیزیک ←
              </Link>
            )}
          </div>
        )}

        {activeTab === 2 && (
          <div className="space-y-5">
            <h2 className="text-lg font-extrabold">۳. آموزش مفهومی</h2>
            <div className="space-y-3 text-sm sm:text-base leading-8 text-[var(--text-secondary)]">
              {s.conceptual.paragraphs.map((p, i) => (
                <p key={i}>
                  <MathText text={p} />
                </p>
              ))}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="rounded-2xl bg-rose-500/10 border border-rose-500/25 p-4 space-y-2">
                <div className="font-bold text-sm text-rose-600 dark:text-rose-400 flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4" /> اشتباهات رایج دانش‌آموزان
                </div>
                <ul className="text-xs leading-6 space-y-1.5 pr-4 list-disc">
                  {s.conceptual.commonMistakes.map((m, i) => (
                    <li key={i}>
                      <MathText text={m} />
                    </li>
                  ))}
                </ul>
              </div>
              <div className="rounded-2xl bg-amber-500/10 border border-amber-500/25 p-4 space-y-2">
                <div className="font-bold text-sm text-amber-700 dark:text-amber-300 flex items-center gap-1.5">
                  <Lightbulb className="w-4 h-4" /> نکات طلایی و روش‌های سریع
                </div>
                <ul className="text-xs leading-6 space-y-1.5 pr-4 list-disc">
                  {s.conceptual.goldenTips.map((tip, i) => (
                    <li key={i}>
                      <MathText text={tip} />
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        )}

        {activeTab === 3 && (
          <div className="space-y-5">
            <h2 className="text-lg font-extrabold">۴. فرمول‌ها و اثبات مرحله‌به‌مرحله</h2>
            {s.formulasAndProofs.map((f, i) => (
              <div key={i} className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)]/50 p-4 space-y-3">
                <div className="font-bold text-sm text-blue-600 dark:text-cyan-400">{f.name}</div>
                <MathFormula latex={f.latex} display />
                <div className="text-xs text-[var(--text-muted)]">
                  <strong>تحلیل ابعادی:</strong> <MathText text={f.dimensions} />
                </div>
                <div className="space-y-1.5 pt-2 border-t border-[var(--border-subtle)]">
                  <div className="text-xs font-bold">مراحل اثبات:</div>
                  <ol className="pr-5 list-decimal text-xs sm:text-sm leading-7 space-y-1 text-[var(--text-secondary)]">
                    {f.proofSteps.map((step, idx) => (
                      <li key={idx}>
                        <MathText text={step} />
                      </li>
                    ))}
                  </ol>
                </div>
              </div>
            ))}
          </div>
        )}

        {activeTab === 4 && (
          <div className="space-y-5">
            <h2 className="text-lg font-extrabold">۵. مثال حل‌شده و روش جایگزین</h2>
            {s.solvedExamples.map((ex, i) => (
              <div key={i} className="rounded-2xl border border-[var(--border-subtle)] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-bold text-base">{ex.title}</h3>
                  <span className="text-[11px] px-2 py-0.5 rounded-full bg-cyan-500/15 text-cyan-600 dark:text-cyan-300 font-semibold">
                    {ex.level}
                  </span>
                </div>
                <div className="text-sm leading-7 bg-[var(--bg-surface-muted)] p-3 rounded-xl">
                  <MathText text={ex.statement} />
                </div>
                <ol className="pr-5 list-decimal text-sm leading-7 space-y-1.5 text-[var(--text-secondary)]">
                  {ex.solutionSteps.map((st, idx) => (
                    <li key={idx}>
                      <MathText text={st} />
                    </li>
                  ))}
                </ol>
                <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/25 p-3 text-xs sm:text-sm">
                  <strong className="text-emerald-700 dark:text-emerald-300">پاسخ نهایی: </strong>
                  <MathText text={ex.answer} />
                </div>
                <div className="rounded-xl bg-indigo-500/10 border border-indigo-500/25 p-3 text-xs leading-6">
                  <strong className="text-indigo-600 dark:text-indigo-300">روش حل جایگزین (المپیادی): </strong>
                  <MathText text={ex.alternativeMethod} />
                </div>
              </div>
            ))}
          </div>
        )}

        {activeTab === 5 && (
          <div className="space-y-4">
            <h2 className="text-lg font-extrabold">۶. تمرین مرحله‌ای</h2>
            {s.stagedExercises.map((ex, i) => (
              <div key={i} className="rounded-2xl border border-[var(--border-subtle)] p-4 space-y-3">
                <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-blue-500/10 text-blue-600 dark:text-cyan-400">
                  سطح {toPersianDigits(ex.level)}
                </span>
                <div className="text-sm leading-7">
                  <MathText text={ex.prompt} />
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setRevealedHints((p) => ({ ...p, [i]: !p[i] }))}
                    className="px-3 py-1.5 rounded-lg border border-amber-500/40 text-amber-600 dark:text-amber-300 text-xs font-semibold cursor-pointer"
                  >
                    {revealedHints[i] ? "مخفی کردن راهنمایی" : "نمایش راهنمایی"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setRevealedAnswers((p) => ({ ...p, [i]: !p[i] }))}
                    className="px-3 py-1.5 rounded-lg border border-emerald-500/40 text-emerald-600 dark:text-emerald-300 text-xs font-semibold cursor-pointer"
                  >
                    {revealedAnswers[i] ? "مخفی کردن پاسخ" : "نمایش پاسخ"}
                  </button>
                </div>
                {revealedHints[i] && (
                  <div className="p-3 rounded-xl bg-amber-500/10 text-xs">
                    <strong>راهنمایی: </strong>
                    <MathText text={ex.hint} />
                  </div>
                )}
                {revealedAnswers[i] && (
                  <div className="p-3 rounded-xl bg-emerald-500/10 text-xs">
                    <strong>پاسخ: </strong>
                    <MathText text={ex.answer} />
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {activeTab === 6 && (
          <div className="space-y-4">
            <h2 className="text-lg font-extrabold flex items-center gap-2">
              <Award className="w-5 h-5 text-amber-500" /> ۷. آزمون پایان درس
            </h2>
            {s.quizQuestions.map((q, qi) => (
              <div key={qi} className="rounded-2xl border border-[var(--border-subtle)] p-4 space-y-3">
                <div className="text-sm font-semibold">
                  {toPersianDigits(qi + 1)}. <MathText text={q.question} />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {q.options.map((opt, oi) => {
                    const selected = quizAnswers[qi] === oi;
                    const isCorrect = quizChecked && oi === q.correctIndex;
                    const isWrong = quizChecked && selected && oi !== q.correctIndex;
                    return (
                      <button
                        key={oi}
                        type="button"
                        onClick={() => !quizChecked && setQuizAnswers((p) => ({ ...p, [qi]: oi }))}
                        className={`p-3 rounded-xl border text-right text-xs transition-all cursor-pointer ${
                          isCorrect
                            ? "border-emerald-500 bg-emerald-500/15 font-bold"
                            : isWrong
                            ? "border-rose-500 bg-rose-500/15"
                            : selected
                            ? "border-blue-500 bg-blue-500/15 font-semibold"
                            : "border-[var(--border-subtle)] hover:border-blue-400"
                        }`}
                      >
                        <MathText text={opt} />
                      </button>
                    );
                  })}
                </div>
                {quizChecked && (
                  <div className="p-3 rounded-xl bg-[var(--bg-surface-muted)] text-xs leading-6">
                    <strong>تحلیل: </strong>
                    <MathText text={q.explanation} />
                  </div>
                )}
              </div>
            ))}

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setQuizChecked(true);
                  const total = s.quizQuestions.length || 1;
                  const correct = s.quizQuestions.filter((q, i) => quizAnswers[i] === q.correctIndex).length;
                  const score = Math.round((correct / total) * 100);
                  saveProgress(score, score >= 70 ? "completed" : "in_progress", 6);
                }}
                disabled={saving}
                className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold cursor-pointer"
              >
                ثبت پاسخ و ذخیره پیشرفت درس
              </button>
              {saveMsg && (
                <span className="text-xs text-emerald-600 dark:text-emerald-400">{saveMsg}</span>
              )}
            </div>
          </div>
        )}

        {activeTab === 7 && (
          <div className="space-y-5">
            <h2 className="text-lg font-extrabold flex items-center gap-2">
              <Network className="w-5 h-5 text-cyan-500" /> ۸. خلاصه، نقشه ذهنی و ارجاع منابع
            </h2>
            <ul className="space-y-2 pr-5 list-disc text-sm text-[var(--text-secondary)]">
              {s.summaryAndMindMap.bullets.map((b, i) => (
                <li key={i}>
                  <MathText text={b} />
                </li>
              ))}
            </ul>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {s.summaryAndMindMap.mindMapNodes.map((node, i) => (
                <div key={i} className="rounded-2xl border border-cyan-500/30 bg-cyan-500/5 p-4 space-y-2">
                  <div className="font-bold text-sm text-cyan-700 dark:text-cyan-300">{node.title}</div>
                  <div className="flex flex-wrap gap-2">
                    {node.children.map((ch) => (
                      <span key={ch} className="px-2.5 py-1 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs">
                        {ch}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
            <div className="space-y-2 pt-2 border-t border-[var(--border-subtle)]">
              <div className="text-xs font-bold text-[var(--text-muted)]">منابع پیشنهادی (بدون شماره صفحه تأییدنشده):</div>
              {s.summaryAndMindMap.references.map((ref, i) => (
                <div key={i} className="text-xs p-3 rounded-xl bg-[var(--bg-surface-muted)]">
                  <strong>{ref.title}</strong> — {ref.section} <span className="text-[var(--text-muted)]">({ref.note})</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 8 && (
          <div className="space-y-4">
            <h2 className="text-lg font-extrabold">۹. تحلیل نقاط ضعف و برنامه رفع اشکال</h2>
            <div className="rounded-2xl bg-rose-500/10 border border-rose-500/25 p-4 space-y-2">
              <div className="font-bold text-sm text-rose-600 dark:text-rose-400">تله‌های پرتکرار:</div>
              <ul className="pr-5 list-disc text-sm space-y-1">
                {s.weaknessAnalysis.typicalTraps.map((t, i) => (
                  <li key={i}>{t}</li>
                ))}
              </ul>
            </div>
            <div className="rounded-2xl bg-emerald-500/10 border border-emerald-500/25 p-4 text-sm leading-7">
              <strong className="text-emerald-700 dark:text-emerald-300">راهبرد پیشنهادی: </strong>
              {s.weaknessAnalysis.remedialStrategy}
            </div>
            <button
              type="button"
              onClick={() => saveProgress(100, "completed", 8)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" /> علامت‌گذاری درس به‌عنوان تکمیل‌شده
            </button>
            {saveMsg && <div className="text-xs text-emerald-500">{saveMsg}</div>}
          </div>
        )}
      </div>

      {/* Bottom Prev / Next + Ask AI Tutor */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          disabled={activeTab === 0}
          onClick={() => setActiveTab((p) => Math.max(0, p - 1))}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-xs font-semibold cursor-pointer disabled:opacity-40"
        >
          <ChevronRight className="w-4 h-4" /> بخش قبلی
        </button>

        <Link
          href={`/tutor?prompt=${encodeURIComponent(`لطفاً درباره درس «${lesson.titleFa}» یک توضیح شهودی‌تر بده و یک مثال المپیادی مطرح کن.`)}`}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-cyan-600/15 border border-cyan-500/35 text-cyan-700 dark:text-cyan-300 text-xs font-bold hover:bg-cyan-600/25 transition-colors"
        >
          <Bot className="w-4 h-4" /> درخواست توضیح بیشتر از معلم هوش مصنوعی
        </Link>

        <button
          type="button"
          disabled={activeTab === 8}
          onClick={() => setActiveTab((p) => Math.min(8, p + 1))}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold cursor-pointer disabled:opacity-40"
        >
          بخش بعدی <ChevronLeft className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
