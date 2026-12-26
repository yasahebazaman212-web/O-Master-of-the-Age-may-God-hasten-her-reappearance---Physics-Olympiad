"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Timer, Award, Play, Loader2, BarChart3, CheckCircle2 } from "lucide-react";
import { EXAM_TYPE_LABELS, toPersianDigits } from "@/lib/utils";

interface ExamRow {
  id: number;
  slug: string;
  titleFa: string;
  examType: string;
  durationMinutes: number;
  difficultyRange: string;
  descriptionFa: string;
  questionIds: number[];
}

interface AttemptRow {
  id: number;
  examId: number;
  score: number;
  correctCount: number;
  totalCount: number;
  startedAt: string;
}

export default function ExamsHubPage() {
  const [exams, setExams] = useState<ExamRow[]>([]);
  const [attempts, setAttempts] = useState<AttemptRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [typeFilter, setTypeFilter] = useState("all");

  useEffect(() => {
    fetch("/api/exams", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        setExams(d.exams ?? []);
        setAttempts(d.attempts ?? []);
      })
      .finally(() => setLoading(false));
  }, []);

  const filtered = typeFilter === "all" ? exams : exams.filter((e) => e.examType === typeFilter);

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <div>
        <Link href="/" className="text-xs text-blue-600 dark:text-cyan-400 hover:underline">
          ← بازگشت به خانه
        </Link>
        <h1 className="text-2xl sm:text-3xl font-extrabold mt-1 flex items-center gap-2">
          <Timer className="w-7 h-7 text-orange-500" />
          آزمون‌های هوشمند و شبیه‌ساز المپیاد
        </h1>
        <p className="text-sm text-[var(--text-muted)] mt-1">
          ۷ نوع آزمون زمان‌دار (تعیین سطح، روزانه، هفتگی، جامع فصل، مرحله اول، مرحله دوم و سطح پیشرفته) همراه با کارنامه تحلیلی.
        </p>
      </div>

      {/* Filter Pills */}
      <div className="flex overflow-x-auto gap-2 pb-1">
        <button
          type="button"
          onClick={() => setTypeFilter("all")}
          className={`px-3.5 py-2 rounded-xl text-xs font-semibold border whitespace-nowrap cursor-pointer ${
            typeFilter === "all"
              ? "bg-blue-600 text-white border-blue-600"
              : "bg-[var(--bg-surface)] border-[var(--border-subtle)]"
          }`}
        >
          همه آزمون‌ها ({toPersianDigits(exams.length)})
        </button>
        {Object.entries(EXAM_TYPE_LABELS).map(([k, v]) => (
          <button
            key={k}
            type="button"
            onClick={() => setTypeFilter(k)}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold border whitespace-nowrap cursor-pointer ${
              typeFilter === k
                ? "bg-blue-600 text-white border-blue-600"
                : "bg-[var(--bg-surface)] border-[var(--border-subtle)]"
            }`}
          >
            {v}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20 gap-2 text-sm text-[var(--text-muted)]">
          <Loader2 className="w-5 h-5 animate-spin text-blue-500" /> در حال بارگذاری آزمون‌ها...
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((ex) => {
            const past = attempts.filter((a) => a.examId === ex.id);
            const bestScore = past.length > 0 ? Math.max(...past.map((p) => p.score)) : null;
            return (
              <div key={ex.id} className="academy-card rounded-2xl p-5 flex flex-col justify-between gap-4">
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-orange-500/15 text-orange-700 dark:text-orange-300">
                      {EXAM_TYPE_LABELS[ex.examType] ?? ex.examType}
                    </span>
                    <span className="text-[11px] font-medium text-[var(--text-muted)] tabular-nums">
                      سطح {toPersianDigits(ex.difficultyRange)}
                    </span>
                  </div>
                  <h2 className="font-bold text-base leading-snug">{ex.titleFa}</h2>
                  <p className="text-xs text-[var(--text-secondary)] leading-6">{ex.descriptionFa}</p>
                  <div className="flex flex-wrap gap-3 text-[11px] text-[var(--text-muted)] pt-1">
                    <span className="inline-flex items-center gap-1 tabular-nums">
                      <Timer className="w-3.5 h-3.5 text-blue-500" /> {toPersianDigits(ex.durationMinutes)} دقیقه
                    </span>
                    <span className="inline-flex items-center gap-1 tabular-nums">
                      <Award className="w-3.5 h-3.5 text-amber-500" /> {toPersianDigits(ex.questionIds?.length || 6)} سؤال
                    </span>
                    {bestScore !== null && (
                      <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-bold">
                        <CheckCircle2 className="w-3.5 h-3.5" /> بهترین: {toPersianDigits(bestScore)}٪
                      </span>
                    )}
                  </div>
                </div>

                <Link
                  href={`/exams/${ex.id}`}
                  className="w-full py-2.5 rounded-xl bg-gradient-to-l from-blue-600 to-cyan-600 hover:from-blue-500 hover:to-cyan-500 text-white text-xs font-bold flex items-center justify-center gap-2 transition-all"
                >
                  <Play className="w-3.5 h-3.5 fill-current" /> شروع آزمون زمان‌دار
                </Link>
              </div>
            );
          })}
        </div>
      )}

      {attempts.length > 0 && (
        <div className="academy-card rounded-2xl p-5 space-y-3">
          <h3 className="font-bold text-sm flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-indigo-500" /> سابقه آزمون‌های ثبت‌شده
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-right">
              <thead>
                <tr className="border-b border-[var(--border-subtle)] text-[var(--text-muted)]">
                  <th className="py-2">نام آزمون</th>
                  <th className="py-2">صحیح / کل</th>
                  <th className="py-2">نمره</th>
                  <th className="py-2">تاریخ</th>
                </tr>
              </thead>
              <tbody>
                {attempts.map((a) => {
                  const ex = exams.find((e) => e.id === a.examId);
                  return (
                    <tr key={a.id} className="border-b border-[var(--border-subtle)]/50">
                      <td className="py-2.5 font-medium">{ex?.titleFa ?? `آزمون #${a.examId}`}</td>
                      <td className="py-2.5 tabular-nums">
                        {toPersianDigits(a.correctCount)} از {toPersianDigits(a.totalCount)}
                      </td>
                      <td className="py-2.5 font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                        {toPersianDigits(a.score)}٪
                      </td>
                      <td className="py-2.5 text-[var(--text-muted)] tabular-nums">
                        {new Date(a.startedAt).toLocaleDateString("fa-IR")}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
