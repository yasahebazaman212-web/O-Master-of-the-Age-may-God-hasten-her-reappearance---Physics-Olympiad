"use client";

import React, { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import {
  Timer,
  Loader2,
  CheckCircle2,
  XCircle,
  Award,
  Send,
} from "lucide-react";
import { MathText, MathFormula } from "@/components/ui/MathText";
import { DIFFICULTY_LABELS, QUESTION_TYPE_LABELS, toPersianDigits } from "@/lib/utils";
import type { ExamAnalytics, QuestionOption, SolutionStep } from "@/db/schema";

interface ExamQ {
  id: number;
  topicTitle: string;
  questionType: string;
  difficulty: number;
  stemFa: string;
  formulaHintLatex: string | null;
  options: QuestionOption[] | null;
  numericalUnit: string | null;
}

interface SubmitResult {
  score: number;
  correctCount: number;
  totalCount: number;
  persisted: boolean;
  analytics: ExamAnalytics;
  detailedFeedback: {
    questionId: number;
    isCorrect: boolean;
    studentAnswer: string;
    expectedAnswer: string;
    solutionSteps: SolutionStep[];
  }[];
}

export default function TimedExamRunnerPage() {
  const params = useParams<{ id: string }>();
  const id = params?.id;

  const [exam, setExam] = useState<{ id: number; titleFa: string; durationMinutes: number } | null>(null);
  const [questions, setQuestions] = useState<ExamQ[]>([]);
  const [loading, setLoading] = useState(true);
  const [secondsLeft, setSecondsLeft] = useState(1800);
  const [elapsed, setElapsed] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<SubmitResult | null>(null);

  useEffect(() => {
    if (!id) return;
    fetch(`/api/exams/${id}`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.exam) {
          setExam(d.exam);
          setQuestions(d.questions ?? []);
          setSecondsLeft(d.exam.durationMinutes * 60);
        }
      })
      .finally(() => setLoading(false));
  }, [id]);

  useEffect(() => {
    if (loading || result || !exam) return;
    const t = setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
      setElapsed((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(t);
  }, [loading, result, exam]);

  async function handleSubmit() {
    if (!id || submitting) return;
    setSubmitting(true);
    try {
      const res = await fetch(`/api/exams/${id}/submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          answers,
          timeSpentSeconds: Math.max(10, elapsed),
        }),
      });
      if (res.ok) {
        const data = await res.json();
        setResult(data);
      }
    } finally {
      setSubmitting(false);
    }
  }

  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
  const ss = String(secondsLeft % 60).padStart(2, "0");

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24 gap-2 text-sm text-[var(--text-muted)]">
        <Loader2 className="w-5 h-5 animate-spin text-blue-500" /> در حال آماده‌سازی جلسه آزمون...
      </div>
    );
  }

  if (!exam) {
    return (
      <div className="max-w-lg mx-auto academy-card rounded-2xl p-8 text-center mt-10">
        آزمون یافت نشد. <Link href="/exams" className="text-blue-500 underline">بازگشت به آزمون‌ها</Link>
      </div>
    );
  }

  if (result) {
    return (
      <div className="max-w-4xl mx-auto space-y-6 animate-fade-in-up">
        <div className="academy-card rounded-3xl p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border-subtle)] pb-4">
            <div>
              <span className="text-xs text-emerald-500 font-bold flex items-center gap-1">
                <Award className="w-4 h-4" /> کارنامه تحلیلی آزمون
              </span>
              <h1 className="text-xl sm:text-2xl font-extrabold mt-1">{exam.titleFa}</h1>
              {!result.persisted && (
                <div className="text-[11px] text-amber-500 mt-1">
                  برای ذخیره دائمی کارنامه در پروفایل خود وارد حساب شوید.
                </div>
              )}
            </div>
            <div className="text-center px-6 py-3 rounded-2xl bg-gradient-to-br from-blue-600/20 to-cyan-500/15 border border-blue-500/30">
              <div className="text-3xl font-extrabold tabular-nums text-blue-600 dark:text-cyan-300">
                {toPersianDigits(result.score)}٪
              </div>
              <div className="text-[11px] text-[var(--text-muted)]">
                {toPersianDigits(result.correctCount)} از {toPersianDigits(result.totalCount)} صحیح
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div className="p-3.5 rounded-xl bg-[var(--bg-surface-muted)] text-center">
              <div className="text-[var(--text-muted)]">میانگین زمان هر سؤال</div>
              <div className="text-lg font-bold tabular-nums mt-1">
                {toPersianDigits(result.analytics.avgTimePerQuestion)} ثانیه
              </div>
            </div>
            <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/25">
              <div className="font-bold text-emerald-700 dark:text-emerald-300">نقاط قوت</div>
              <div className="mt-1">
                {result.analytics.strengths.length > 0 ? result.analytics.strengths.join("، ") : "نیازمند تمرین بیشتر"}
              </div>
            </div>
            <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/25">
              <div className="font-bold text-rose-700 dark:text-rose-300">نقاط ضعف</div>
              <div className="mt-1">
                {result.analytics.weaknesses.length > 0 ? result.analytics.weaknesses.join("، ") : "ضعف خاصی ثبت نشد ✓"}
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <div className="text-sm font-bold">عملکرد به تفکیک مبحث:</div>
            {result.analytics.byTopic.map((bt) => (
              <div key={bt.topicTitle} className="space-y-1 text-xs">
                <div className="flex justify-between">
                  <span className="font-medium">{bt.topicTitle}</span>
                  <span className="tabular-nums font-bold">
                    {toPersianDigits(bt.accuracy)}٪ ({toPersianDigits(bt.correct)}/{toPersianDigits(bt.total)})
                  </span>
                </div>
                <div className="h-2 rounded-full bg-[var(--bg-surface-muted)] overflow-hidden">
                  <div
                    className={`h-full ${bt.accuracy >= 70 ? "bg-emerald-500" : bt.accuracy >= 45 ? "bg-amber-500" : "bg-rose-500"}`}
                    style={{ width: `${bt.accuracy}%` }}
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="p-4 rounded-2xl bg-blue-500/10 border border-blue-500/25 text-xs space-y-1.5">
            <div className="font-bold text-blue-600 dark:text-cyan-400">توصیه هوشمند بعدی:</div>
            <ul className="pr-4 list-disc space-y-1">
              {result.analytics.recommendations.map((r, i) => (
                <li key={i}>{r}</li>
              ))}
            </ul>
          </div>

          <div className="space-y-3 pt-3 border-t border-[var(--border-subtle)]">
            <div className="text-sm font-bold">پاسخ‌نامه تشریحی:</div>
            {result.detailedFeedback.map((fb, idx) => (
              <div key={fb.questionId} className="p-3.5 rounded-xl bg-[var(--bg-surface-muted)] text-xs space-y-2">
                <div className="flex items-center justify-between font-bold">
                  <span>سؤال {toPersianDigits(idx + 1)}</span>
                  <span className={`inline-flex items-center gap-1 ${fb.isCorrect ? "text-emerald-500" : "text-rose-500"}`}>
                    {fb.isCorrect ? <CheckCircle2 className="w-4 h-4" /> : <XCircle className="w-4 h-4" />}
                    {fb.isCorrect ? "صحیح" : "نیازمند مرور"}
                  </span>
                </div>
                <div>پاسخ شما: <strong>{fb.studentAnswer}</strong> | پاسخ مرجع: <strong>{fb.expectedAnswer}</strong></div>
                {fb.solutionSteps.map((st, si) => (
                  <div key={si}>
                    <MathText text={st.step} />
                    {st.math && <MathFormula latex={st.math} display className="py-1.5 text-xs" />}
                  </div>
                ))}
              </div>
            ))}
          </div>

          <div className="flex flex-wrap gap-2">
            <Link href="/exams" className="px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-bold">
              بازگشت به آزمون‌ها
            </Link>
            <Link href="/analytics" className="px-4 py-2 rounded-xl border border-[var(--border-subtle)] text-xs font-semibold">
              مشاهده داشبورد پیشرفت
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-5">
      {/* Sticky Timer Bar */}
      <div className="sticky top-16 z-30 academy-card rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-bold text-sm sm:text-base">{exam.titleFa}</h1>
          <div className="text-[11px] text-[var(--text-muted)]">
            {toPersianDigits(Object.keys(answers).length)} از {toPersianDigits(questions.length)} سؤال پاسخ داده شده
          </div>
        </div>
        <div className="flex items-center gap-3">
          <div
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-mono-math font-bold text-sm border tabular-nums ${
              secondsLeft < 180
                ? "bg-rose-500/15 text-rose-500 border-rose-500/35"
                : "bg-blue-500/10 text-blue-600 dark:text-cyan-300 border-blue-500/25"
            }`}
          >
            <Timer className="w-4 h-4" />
            {toPersianDigits(mm)}:{toPersianDigits(ss)}
          </div>
          <button
            type="button"
            disabled={submitting}
            onClick={handleSubmit}
            className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer inline-flex items-center gap-1.5"
          >
            {submitting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
            پایان و تصحیح
          </button>
        </div>
      </div>

      {/* Question Cards */}
      <div className="space-y-4">
        {questions.map((q, idx) => (
          <div key={q.id} className="academy-card rounded-2xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="w-7 h-7 rounded-lg bg-blue-600 text-white text-xs font-bold flex items-center justify-center">
                  {toPersianDigits(idx + 1)}
                </span>
                <span className="text-xs font-bold">{q.topicTitle}</span>
              </div>
              <div className="flex gap-1.5">
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-[var(--bg-surface-muted)]">
                  {QUESTION_TYPE_LABELS[q.questionType] ?? q.questionType}
                </span>
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${(DIFFICULTY_LABELS[q.difficulty] ?? DIFFICULTY_LABELS[3]).badgeClass}`}>
                  سطح {toPersianDigits(q.difficulty)}
                </span>
              </div>
            </div>

            <div className="text-sm sm:text-base leading-8">
              <MathText text={q.stemFa} />
            </div>

            {q.options && q.options.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {q.options.map((opt) => (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => setAnswers((p) => ({ ...p, [String(q.id)]: opt.key }))}
                    className={`p-3 rounded-xl border text-right text-xs sm:text-sm flex items-center gap-2 transition-all cursor-pointer ${
                      answers[String(q.id)] === opt.key
                        ? "border-blue-500 bg-blue-500/15 font-bold"
                        : "border-[var(--border-subtle)] hover:border-blue-400"
                    }`}
                  >
                    <span className="w-6 h-6 rounded-md bg-[var(--bg-surface-muted)] flex items-center justify-center text-xs font-bold shrink-0">
                      {opt.key}
                    </span>
                    <MathText text={opt.text} />
                  </button>
                ))}
              </div>
            ) : (
              <div className="space-y-1.5">
                <label className="text-xs text-[var(--text-muted)] block">
                  پاسخ عددی یا تشریحی خود را وارد کنید {q.numericalUnit ? `(یکا: ${q.numericalUnit})` : ""}:
                </label>
                <textarea
                  rows={2}
                  value={answers[String(q.id)] || ""}
                  onChange={(e) => setAnswers((p) => ({ ...p, [String(q.id)]: e.target.value }))}
                  className="w-full rounded-xl p-2.5 bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] text-sm"
                  placeholder="پاسخ خود را بنویسید..."
                />
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
