"use client";

import React, { useEffect, useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  CheckSquare,
  Upload,
  Loader2,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Sparkles,
} from "lucide-react";
import { MathText } from "@/components/ui/MathText";
import { LatexToolbar } from "@/components/ui/LatexToolbar";
import { toPersianDigits } from "@/lib/utils";
import type { GradingResult } from "@/lib/smart-grader";
import type { GeneratedQuestionPayload } from "@/lib/question-generator";

interface BankQuestionOption {
  id: number;
  stemFa: string;
  numericalAnswer: string | null;
  numericalUnit: string | null;
}

function GraderContent() {
  const searchParams = useSearchParams();
  const initialQId = searchParams.get("questionId");

  const [questions, setQuestions] = useState<BankQuestionOption[]>([]);
  const [selectedQId, setSelectedQId] = useState<string>(initialQId || "");
  const [submittedText, setSubmittedText] = useState("");
  const [expectedNum, setExpectedNum] = useState("");
  const [expectedUnit, setExpectedUnit] = useState("m/s");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [report, setReport] = useState<{
    result: GradingResult;
    remedialQuestion: GeneratedQuestionPayload | null;
    persisted: boolean;
  } | null>(null);

  useEffect(() => {
    fetch("/api/questions?limit=20", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => setQuestions(d.questions ?? []))
      .catch(() => {});
  }, []);

  async function handleGrade(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setReport(null);
    setLoading(true);
    try {
      const res = await fetch("/api/submissions/grade", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          questionId: selectedQId ? Number(selectedQId) : null,
          submittedText,
          expectedNumerical: !selectedQId && expectedNum ? expectedNum : null,
          expectedUnit: !selectedQId && expectedUnit ? expectedUnit : null,
          hasImageAttachment: Boolean(imageFile),
          imageName: imageFile?.name ?? null,
          timeSpentSeconds: 90,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "خطا در تصحیح پاسخ");
        return;
      }
      setReport(data);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div>
        <Link href="/" className="text-xs text-blue-600 dark:text-cyan-400 hover:underline">
          ← بازگشت به خانه
        </Link>
        <h1 className="text-2xl sm:text-3xl font-extrabold mt-1 flex items-center gap-2">
          <CheckSquare className="w-7 h-7 text-rose-500" />
          سیستم هوشمند تصحیح و تحلیل پاسخ
        </h1>
        <p className="text-sm text-[var(--text-muted)] mt-1">
          جداسازی دقیق خطاهای ریاضی/محاسباتی، خطاهای مفهومی فیزیکی، خطای انتخاب فرمول و اشتباه یکاها + تولید تمرین رفع ضعف.
        </p>
      </div>

      <form onSubmit={handleGrade} className="academy-card rounded-3xl p-5 sm:p-6 space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="text-xs font-bold block">انتخاب سؤال از بانک (اختیاری)</label>
            <select
              value={selectedQId}
              onChange={(e) => setSelectedQId(e.target.value)}
              className="w-full h-10 px-3 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] text-xs"
            >
              <option value="">مسئله دلخواه / آزاد</option>
              {questions.map((q) => (
                <option key={q.id} value={q.id}>
                  #{toPersianDigits(q.id)} — {q.stemFa.replace(/\$/g, "").slice(0, 65)}...
                </option>
              ))}
            </select>
          </div>

          {!selectedQId && (
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1.5">
                <label className="text-xs font-bold block">پاسخ عددی مرجع (اختیاری)</label>
                <input
                  value={expectedNum}
                  onChange={(e) => setExpectedNum(e.target.value)}
                  placeholder="مثلاً: 20"
                  dir="ltr"
                  className="w-full h-10 px-3 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] text-xs text-left"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-bold block">یکای مورد انتظار</label>
                <input
                  value={expectedUnit}
                  onChange={(e) => setExpectedUnit(e.target.value)}
                  placeholder="m/s"
                  dir="ltr"
                  className="w-full h-10 px-3 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] text-xs text-left"
                />
              </div>
            </div>
          )}
        </div>

        <div className="space-y-2">
          <label className="text-xs font-bold block">مراحل راه‌حل خود را خط‌به‌خط بنویسید:</label>
          <textarea
            rows={5}
            value={submittedText}
            onChange={(e) => setSubmittedText(e.target.value)}
            placeholder="مثال:&#10;v = v0 + a*t&#10;v = 0 + 4*5 = 20 m/s"
            className="w-full rounded-xl p-3 bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] text-sm focus:outline-none focus:border-rose-500"
          />
          <LatexToolbar
            value={submittedText}
            onInsert={(s) => setSubmittedText((p) => `${p} ${s}`)}
          />
        </div>

        {/* Handwritten Image Upload */}
        <div className="rounded-2xl border border-dashed border-[var(--border-subtle)] p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-[var(--bg-surface-muted)]/40">
          <div className="space-y-1">
            <div className="text-xs font-bold flex items-center gap-1.5">
              <Upload className="w-4 h-4 text-blue-500" />
              ارسال تصویر دست‌نویس راه‌حل (اختیاری)
            </div>
            <div className="text-[11px] text-[var(--text-muted)]">
              در حالت آفلاین (بدون کلید API بینایی ماشین)، تصویر پیوست و ثبت می‌شود؛ برای بررسی خط‌به‌خط محاسبات، متن فرمول را نیز وارد کنید.
            </div>
          </div>
          <label className="px-4 py-2 rounded-xl border border-blue-500/40 bg-blue-500/10 text-blue-700 dark:text-cyan-300 text-xs font-bold cursor-pointer shrink-0">
            {imageFile ? imageFile.name : "انتخاب تصویر"}
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => setImageFile(e.target.files?.[0] ?? null)}
            />
          </label>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-rose-500/10 text-rose-600 text-xs">{error}</div>
        )}

        <button
          type="submit"
          disabled={loading}
          className="px-6 py-3 rounded-xl bg-gradient-to-l from-rose-600 to-orange-500 hover:from-rose-500 hover:to-orange-400 text-white text-sm font-bold shadow-sm cursor-pointer disabled:opacity-60 inline-flex items-center gap-2"
        >
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckSquare className="w-4 h-4" />}
          شروع تصحیح و تحلیل خط‌به‌خط
        </button>
      </form>

      {/* Analytical Grading Report */}
      {report && (
        <div className="space-y-5 animate-fade-in-up">
          <div className="academy-card rounded-3xl p-5 sm:p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border-subtle)] pb-4">
              <div>
                <h2 className="text-lg font-extrabold">کارنامه تحلیلی تصحیح پاسخ</h2>
                <div className="text-xs text-[var(--text-muted)] mt-0.5">
                  {report.persisted
                    ? "نتیجه در تاریخچه و داشبورد پیشرفت شما ذخیره شد."
                    : "برای ذخیره دائمی نتیجه در تحلیل عملکرد، وارد حساب کاربری شوید."}
                </div>
              </div>
              <div
                className={`text-3xl font-extrabold tabular-nums px-5 py-2 rounded-2xl border ${
                  report.result.score >= 80
                    ? "bg-emerald-500/15 border-emerald-500/35 text-emerald-600 dark:text-emerald-300"
                    : report.result.score >= 55
                    ? "bg-amber-500/15 border-amber-500/35 text-amber-600 dark:text-amber-300"
                    : "bg-rose-500/15 border-rose-500/35 text-rose-600 dark:text-rose-300"
                }`}
              >
                {toPersianDigits(report.result.score)}/۱۰۰
              </div>
            </div>

            {/* Step-by-step audit */}
            <div className="space-y-2">
              <div className="text-sm font-bold">بررسی مرحله‌به‌مرحله:</div>
              {report.result.stepAnalysis.map((st, idx) => (
                <div
                  key={idx}
                  className="p-3 rounded-xl bg-[var(--bg-surface-muted)] flex items-start gap-2.5 text-xs"
                >
                  {st.status === "correct" && <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />}
                  {st.status === "warning" && <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />}
                  {st.status === "error" && <XCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />}
                  <div className="space-y-0.5">
                    <div className="font-mono-math font-semibold">{st.line}</div>
                    <div className="text-[var(--text-secondary)]">{st.feedback}</div>
                  </div>
                </div>
              ))}
            </div>

            {/* 4-Category Error Separation */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
              <ErrorBox title="خطاهای محاسباتی و ریاضی" items={report.result.mathErrors} color="rose" />
              <ErrorBox title="خطاهای مفهومی و فیزیکی" items={report.result.physicsErrors} color="orange" />
              <ErrorBox title="خطا در انتخاب فرمول" items={report.result.formulaErrors} color="amber" />
              <ErrorBox title="خطا در یکاها و ابعاد SI" items={report.result.unitErrors} color="indigo" />
            </div>

            {/* Strengths / Weaknesses */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
              <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/25 p-3.5 space-y-1.5">
                <div className="font-bold text-emerald-700 dark:text-emerald-300">نقاط قوت:</div>
                <ul className="pr-4 list-disc space-y-1">
                  {report.result.strengths.map((s, i) => (
                    <li key={i}>{s}</li>
                  ))}
                </ul>
              </div>
              <div className="rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] p-3.5 space-y-1.5">
                <div className="font-bold">راه‌حل صحیح مرجع:</div>
                <div className="leading-6">
                  <MathText text={report.result.correctSolutionFa} />
                </div>
              </div>
            </div>
          </div>

          {/* Targeted Remedial Question */}
          {report.remedialQuestion && (
            <div className="academy-card rounded-3xl p-5 border-amber-500/40 space-y-3">
              <div className="flex items-center gap-2 font-bold text-sm text-amber-600 dark:text-amber-300">
                <Sparkles className="w-4 h-4" />
                تمرین اختصاصی پیشنهادی برای رفع ضعف
              </div>
              <div className="text-sm leading-7">
                <MathText text={report.remedialQuestion.stemFa} />
              </div>
              <Link
                href="/questions"
                className="text-xs font-bold text-blue-600 dark:text-cyan-400 hover:underline inline-block"
              >
                مشاهده و حل مسائل مشابه بیشتر در بانک سؤال ←
              </Link>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function ErrorBox({
  title,
  items,
  color,
}: {
  title: string;
  items: string[];
  color: "rose" | "orange" | "amber" | "indigo";
}) {
  const styles = {
    rose: "bg-rose-500/10 border-rose-500/25 text-rose-700 dark:text-rose-300",
    orange: "bg-orange-500/10 border-orange-500/25 text-orange-700 dark:text-orange-300",
    amber: "bg-amber-500/10 border-amber-500/25 text-amber-700 dark:text-amber-300",
    indigo: "bg-indigo-500/10 border-indigo-500/25 text-indigo-700 dark:text-indigo-300",
  }[color];

  return (
    <div className={`rounded-xl border p-3.5 space-y-1.5 ${styles}`}>
      <div className="font-bold">{title}</div>
      {items.length === 0 ? (
        <div className="text-emerald-600 dark:text-emerald-400">موردی شناسایی نشد ✓</div>
      ) : (
        <ul className="pr-4 list-disc space-y-1 text-[var(--text-primary)]">
          {items.map((it, i) => (
            <li key={i}>
              <MathText text={it} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default function GraderPage() {
  return (
    <Suspense fallback={<div className="py-20 text-center text-sm">در حال بارگذاری مصحح هوشمند...</div>}>
      <GraderContent />
    </Suspense>
  );
}
