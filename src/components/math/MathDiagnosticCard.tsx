"use client";

import React, { useState } from "react";
import { CheckCircle2, Sparkles, Loader2, ArrowLeft } from "lucide-react";
import { MathText } from "@/components/ui/MathText";
import { toPersianDigits } from "@/lib/utils";
import Link from "next/link";

const QUIZ = [
  {
    key: "algebraScore",
    category: "جبر پایه و معادلات",
    question: "اگر $2^{x+1} = 16$ باشد، مقدار $x$ چند است؟",
    options: ["$2$", "$3$", "$4$", "$5$"],
    correct: 1,
  },
  {
    key: "trigScore",
    category: "مثلثات و تقریب زاویه کوچک",
    question: "برای زاویه بسیار کوچک $\\theta$ (برحسب رادیان)، کدام تقریب درست است؟",
    options: ["$\\cos\\theta \\approx \\theta$", "$\\sin\\theta \\approx \\theta$", "$\\tan\\theta \\approx 1$", "$\\sin\\theta \\approx 1-\\theta$"],
    correct: 1,
  },
  {
    key: "vectorsScore",
    category: "بردارها و ضرب داخلی/خارجی",
    question: "ضرب داخلی دو بردار عمود بر هم ($\\theta = 90^\\circ$) برابر چیست؟",
    options: ["$AB$", "$-AB$", "$0$", "$1$"],
    correct: 2,
  },
  {
    key: "calculusScore",
    category: "مشتق و انتگرال",
    question: "مشتق تابع $x(t) = 3t^2 + 4t$ نسبت به زمان برابر چیست؟",
    options: ["$3t+4$", "$6t+4$", "$t^3+2t^2$", "$6$"],
    correct: 1,
  },
  {
    key: "diffEqScore",
    category: "معادلات دیفرانسیل",
    question: "پاسخ عمومی معادله دیفرانسیل $\\frac{d^2x}{dt^2} + \\omega^2 x = 0$ کدام است؟",
    options: ["$A e^{\\omega t}$", "$A\\cos(\\omega t + \\phi)$", "$A t^2$", "$A\\ln t$"],
    correct: 1,
  },
];

export function MathDiagnosticCard() {
  const [open, setOpen] = useState(false);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{
    mathScore: number;
    recommendedStartPath: string[];
    persisted: boolean;
  } | null>(null);

  async function submitDiagnostic() {
    setLoading(true);
    try {
      const payload = {
        algebraScore: answers[0] === QUIZ[0].correct ? 100 : 35,
        trigScore: answers[1] === QUIZ[1].correct ? 100 : 35,
        vectorsScore: answers[2] === QUIZ[2].correct ? 100 : 35,
        calculusScore: answers[3] === QUIZ[3].correct ? 100 : 35,
        diffEqScore: answers[4] === QUIZ[4].correct ? 100 : 35,
      };
      const res = await fetch("/api/math/diagnostic", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        const data = await res.json();
        setResult(data);
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="academy-card rounded-2xl p-5 border-indigo-500/30 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-bold text-base flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-indigo-500" />
            سیستم هوشمند تشخیص پیش‌نیاز ریاضیات
          </h2>
          <p className="text-xs text-[var(--text-muted)] mt-1">
            با پاسخ به ۵ سؤال کوتاه، نقطه شروع دقیق خود را در آکادمی ۱۰ فصلی ریاضیات فیزیک مشخص کنید.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setOpen((p) => !p);
            setResult(null);
          }}
          className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold cursor-pointer shrink-0"
        >
          {open ? "بستن آزمون" : "شروع ارزیابی پیش‌نیاز"}
        </button>
      </div>

      {open && !result && (
        <div className="space-y-4 pt-2 border-t border-[var(--border-subtle)]">
          {QUIZ.map((q, idx) => (
            <div key={q.key} className="rounded-xl bg-[var(--bg-surface-muted)] p-3.5 space-y-2">
              <div className="text-[11px] font-bold text-indigo-600 dark:text-indigo-400">
                {toPersianDigits(idx + 1)}. {q.category}
              </div>
              <div className="text-sm font-medium">
                <MathText text={q.question} />
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
                {q.options.map((opt, optIdx) => (
                  <button
                    key={optIdx}
                    type="button"
                    onClick={() => setAnswers((p) => ({ ...p, [idx]: optIdx }))}
                    className={`p-2 rounded-lg text-xs border text-center transition-all cursor-pointer ${
                      answers[idx] === optIdx
                        ? "border-indigo-500 bg-indigo-500/15 font-bold"
                        : "border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-indigo-400"
                    }`}
                  >
                    <MathText text={opt} />
                  </button>
                ))}
              </div>
            </div>
          ))}
          <button
            type="button"
            onClick={submitDiagnostic}
            disabled={loading || Object.keys(answers).length < QUIZ.length}
            className="px-6 py-2.5 rounded-xl bg-gradient-to-l from-indigo-600 to-blue-600 text-white text-xs font-bold cursor-pointer disabled:opacity-50 inline-flex items-center gap-2"
          >
            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
            تحلیل سطح ریاضی و پیشنهاد مسیر شروع
          </button>
        </div>
      )}

      {result && (
        <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/30 p-4 space-y-3">
          <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-300 font-bold text-sm">
            <CheckCircle2 className="w-5 h-5" />
            امتیاز پیش‌نیاز ریاضی شما: {toPersianDigits(result.mathScore)}٪
          </div>
          <div className="text-xs font-semibold">مسیر شروع پیشنهادی آکادمی:</div>
          <ul className="space-y-1.5 text-xs list-disc pr-5">
            {result.recommendedStartPath.map((rec) => (
              <li key={rec}>{rec}</li>
            ))}
          </ul>
          <div className="flex items-center gap-3 pt-1">
            <Link
              href="/lessons/math-derivatives-physics-bridge"
              className="text-xs font-bold text-blue-600 dark:text-cyan-400 inline-flex items-center gap-1 hover:underline"
            >
              ورود به درس کاربرد مشتق در فیزیک <ArrowLeft className="w-3.5 h-3.5" />
            </Link>
            {!result.persisted && (
              <span className="text-[11px] text-amber-600 dark:text-amber-400">
                (برای ذخیره دائمی نتیجه در پروفایل، وارد حساب شوید)
              </span>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
