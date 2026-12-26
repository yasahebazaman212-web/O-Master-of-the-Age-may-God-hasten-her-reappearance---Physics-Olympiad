"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Loader2,
  Lightbulb,
  CheckCircle2,
  Sparkles,
  ArrowLeft,
  ChevronRight,
} from "lucide-react";
import { MathText, MathFormula } from "@/components/ui/MathText";
import { LatexToolbar } from "@/components/ui/LatexToolbar";
import { DIFFICULTY_LABELS, QUESTION_TYPE_LABELS, toPersianDigits } from "@/lib/utils";
import type { QuestionOption, SolutionStep } from "@/db/schema";

interface PracticeQ {
  id: number;
  questionType: string;
  difficulty: number;
  stemFa: string;
  formulaHintLatex: string | null;
  options: QuestionOption[] | null;
  correctOption: string | null;
  numericalAnswer: string | null;
  numericalUnit: string | null;
  solutionSteps: SolutionStep[];
  alternativeMethodFa: string;
}

export default function PracticePage() {
  const [pool, setPool] = useState<PracticeQ[]>([]);
  const [index, setIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [showHint, setShowHint] = useState(false);
  const [studentInput, setStudentInput] = useState("");
  const [checking, setChecking] = useState(false);
  const [feedback, setFeedback] = useState<{ score: number; isCorrect: boolean; msg: string } | null>(null);

  useEffect(() => {
    fetch("/api/questions?limit=20", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => setPool(d.questions ?? []))
      .finally(() => setLoading(false));
  }, []);

  const current = pool[index];

  async function checkAnswer() {
    if (!current || !studentInput.trim()) return;
    setChecking(true);
    try {
      const res = await fetch("/api/submissions/grade", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          questionId: current.id,
          submittedText: studentInput,
          timeSpentSeconds: 95,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        setFeedback({
          score: data.result.score,
          isCorrect: data.result.isCorrect,
          msg: data.result.isCorrect
            ? "آفرین! پاسخ شما علمی و دقیق است."
            : data.result.physicsErrors?.[0] || data.result.unitErrors?.[0] || "مراحل حل و یکاها را دوباره بررسی کنید.",
        });
      }
    } finally {
      setChecking(false);
    }
  }

  function goTo(nextIdx: number) {
    setIndex(nextIdx);
    setShowHint(false);
    setStudentInput("");
    setFeedback(null);
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24 text-sm text-[var(--text-muted)] gap-2">
        <Loader2 className="w-5 h-5 animate-spin text-blue-500" />
        در حال آماده‌سازی میز تمرین...
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <Link href="/" className="text-xs text-blue-600 dark:text-cyan-400 hover:underline">
            ← بازگشت به خانه
          </Link>
          <h1 className="text-2xl font-extrabold mt-1">محیط حل مسائل و تمرین مرحله‌ای</h1>
        </div>
        <div className="text-xs font-bold px-3 py-1.5 rounded-full bg-[var(--bg-surface)] border border-[var(--border-subtle)] tabular-nums">
          مسئله {toPersianDigits(index + 1)} از {toPersianDigits(pool.length)}
        </div>
      </div>

      {current && (
        <div className="academy-card rounded-3xl p-5 sm:p-7 space-y-5">
          <div className="flex flex-wrap gap-2">
            <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${(DIFFICULTY_LABELS[current.difficulty] ?? DIFFICULTY_LABELS[2]).badgeClass}`}>
              {(DIFFICULTY_LABELS[current.difficulty] ?? DIFFICULTY_LABELS[2]).label}
            </span>
            <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-[var(--bg-surface-muted)]">
              {QUESTION_TYPE_LABELS[current.questionType] ?? current.questionType}
            </span>
          </div>

          <div className="text-base leading-8 font-medium">
            <MathText text={current.stemFa} />
          </div>

          {current.formulaHintLatex && (
            <div>
              <button
                type="button"
                onClick={() => setShowHint((p) => !p)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300 text-xs font-bold cursor-pointer"
              >
                <Lightbulb className="w-3.5 h-3.5" />
                {showHint ? "پنهان کردن راهنمایی" : "نیاز به راهنمایی دارم (بدون لو دادن جواب)"}
              </button>
              {showHint && (
                <div className="mt-2">
                  <MathFormula latex={current.formulaHintLatex} display />
                </div>
              )}
            </div>
          )}

          <div className="space-y-2.5 pt-2 border-t border-[var(--border-subtle)]">
            <label className="text-xs font-bold block">
              مراحل حل و پاسخ نهایی (همراه با یکا) را بنویسید:
            </label>
            <textarea
              rows={4}
              value={studentInput}
              onChange={(e) => setStudentInput(e.target.value)}
              placeholder="مثال:&#10;v = v0 + at&#10;v = 0 + 4*5 = 20 m/s"
              className="w-full rounded-xl p-3 bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] text-sm focus:outline-none focus:border-blue-500"
            />
            <LatexToolbar
              value={studentInput}
              onInsert={(snippet) => setStudentInput((p) => `${p} ${snippet}`)}
            />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={checkAnswer}
              disabled={checking || !studentInput.trim()}
              className="px-5 py-2.5 rounded-xl bg-gradient-to-l from-blue-600 to-cyan-600 text-white text-xs sm:text-sm font-bold cursor-pointer disabled:opacity-50 inline-flex items-center gap-2"
            >
              {checking ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
              بررسی هوشمند پاسخ
            </button>
            <Link
              href={`/grader?questionId=${current.id}`}
              className="text-xs font-semibold text-rose-500 hover:underline"
            >
              باز کردن در مصحح خط‌به‌خط ←
            </Link>
          </div>

          {feedback && (
            <div
              className={`rounded-2xl p-4 border text-xs sm:text-sm space-y-2 ${
                feedback.isCorrect
                  ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-300"
                  : "bg-amber-500/10 border-amber-500/30 text-amber-800 dark:text-amber-200"
              }`}
            >
              <div className="font-bold">نمره: {toPersianDigits(feedback.score)} از ۱۰۰</div>
              <div>
                <MathText text={feedback.msg} />
              </div>
            </div>
          )}

          <div className="flex items-center justify-between pt-3 border-t border-[var(--border-subtle)]">
            <button
              type="button"
              disabled={index === 0}
              onClick={() => goTo(Math.max(0, index - 1))}
              className="inline-flex items-center gap-1 px-4 py-2 rounded-xl border border-[var(--border-subtle)] text-xs font-semibold cursor-pointer disabled:opacity-40"
            >
              <ChevronRight className="w-4 h-4" /> قبلی
            </button>
            <Link
              href="/questions"
              className="inline-flex items-center gap-1 text-xs font-bold text-amber-600 dark:text-amber-400"
            >
              <Sparkles className="w-3.5 h-3.5" /> تولید سؤال تازه
            </Link>
            <button
              type="button"
              disabled={index >= pool.length - 1}
              onClick={() => goTo(Math.min(pool.length - 1, index + 1))}
              className="inline-flex items-center gap-1 px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-bold cursor-pointer disabled:opacity-40"
            >
              بعدی <ArrowLeft className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
