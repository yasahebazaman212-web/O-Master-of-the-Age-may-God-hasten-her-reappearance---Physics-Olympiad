"use client";

import React, { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import {
  Sparkles,
  Loader2,
  CheckCircle2,
  XCircle,
  BookOpen,
  Lightbulb,
  GitBranch,
  CheckSquare,
  RefreshCw,
} from "lucide-react";
import { MathText, MathFormula } from "@/components/ui/MathText";
import {
  DIFFICULTY_LABELS,
  QUESTION_TYPE_LABELS,
  toPersianDigits,
} from "@/lib/utils";
import type { QuestionOption, SolutionStep } from "@/db/schema";

interface QuestionRow {
  id: number;
  questionType: string;
  difficulty: number;
  isHallidayInspired: boolean;
  stemFa: string;
  formulaHintLatex: string | null;
  options: QuestionOption[] | null;
  correctOption: string | null;
  numericalAnswer: string | null;
  numericalUnit: string | null;
  solutionSteps: SolutionStep[];
  alternativeMethodFa: string;
  formulasUsed: string[];
  keyTipsFa: string;
  sourceRef: string;
  isAiGenerated: boolean;
  topic: { slug: string; titleFa: string } | null;
}

interface TopicOpt {
  slug: string;
  titleFa: string;
}

export default function QuestionsBankPage() {
  const [questions, setQuestions] = useState<QuestionRow[]>([]);
  const [topics, setTopics] = useState<TopicOpt[]>([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);

  const [topicFilter, setTopicFilter] = useState("all");
  const [diffFilter, setDiffFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");
  const [hallidayOnly, setHallidayOnly] = useState(false);

  const [selectedOptions, setSelectedOptions] = useState<Record<number, string>>({});
  const [expandedSolutions, setExpandedSolutions] = useState<Record<number, boolean>>({});
  const [toast, setToast] = useState("");

  const loadQuestions = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (topicFilter !== "all") qs.set("topic", topicFilter);
      if (diffFilter !== "all") qs.set("difficulty", diffFilter);
      if (typeFilter !== "all") qs.set("type", typeFilter);
      if (hallidayOnly) qs.set("halliday", "true");
      const res = await fetch(`/api/questions?${qs.toString()}`, { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setQuestions(data.questions ?? []);
        if (data.topics) setTopics(data.topics);
      }
    } finally {
      setLoading(false);
    }
  }, [topicFilter, diffFilter, typeFilter, hallidayOnly]);

  useEffect(() => {
    loadQuestions();
  }, [loadQuestions]);

  async function handleGenerateNew() {
    setGenerating(true);
    setToast("");
    try {
      const res = await fetch("/api/questions/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          topicSlug: topicFilter === "all" ? undefined : topicFilter,
          difficulty: diffFilter === "all" ? undefined : Number(diffFilter),
          questionType: typeFilter === "all" ? "mcq" : typeFilter,
          hallidayOnly: hallidayOnly || undefined,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        setQuestions((prev) => [data.question, ...prev]);
        setToast("سؤال جدید، غیرتکراری و اعتبارسنجی‌شده در پایگاه داده ساخته شد.");
      }
    } finally {
      setGenerating(false);
    }
  }

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <Link href="/" className="text-xs text-blue-600 dark:text-cyan-400 hover:underline">
            ← بازگشت به خانه
          </Link>
          <h1 className="text-2xl sm:text-3xl font-extrabold mt-1">
            بانک سؤال هوشمند و بی‌نهایت
          </h1>
          <p className="text-sm text-[var(--text-muted)] mt-1">
            تولید پویای مسائل غیرتکراری با کنترل ابعادی و پاسخ مستقل در ۷ سطح دشواری و ۹ نوع سؤال.
          </p>
        </div>

        <button
          type="button"
          onClick={handleGenerateNew}
          disabled={generating}
          className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-gradient-to-l from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-slate-950 font-extrabold text-xs sm:text-sm shadow-md cursor-pointer disabled:opacity-60 shrink-0"
        >
          {generating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
          تولید سؤال جدید (موتور پارامتریک هوشمند)
        </button>
      </div>

      {toast && (
        <div className="rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-700 dark:text-emerald-300 px-4 py-2.5 text-xs font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" />
          {toast}
        </div>
      )}

      {/* Honest Generation Mode Notice */}
      <div className="rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] px-4 py-2.5 text-[11px] text-[var(--text-secondary)]">
        <strong>وضعیت موتور تولید سؤال:</strong> سؤالات جدید با الگوریتم پارامتریک علمی داخلی تولید می‌شوند (پارامترها و اعداد تصادفی‌سازی شده، پاسخ دقیق و روش جایگزین محاسبه می‌شود و از طریق اثر انگشت SHA-256 از تکرار جلوگیری می‌گردد).
      </div>

      {/* Filters */}
      <div className="academy-card rounded-2xl p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-center">
        <select
          value={topicFilter}
          onChange={(e) => setTopicFilter(e.target.value)}
          className="h-10 px-3 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] text-xs"
        >
          <option value="all">همه سرفصل‌ها</option>
          {topics.map((t) => (
            <option key={t.slug} value={t.slug}>
              {t.titleFa}
            </option>
          ))}
        </select>

        <select
          value={diffFilter}
          onChange={(e) => setDiffFilter(e.target.value)}
          className="h-10 px-3 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] text-xs"
        >
          <option value="all">همه ۷ سطح دشواری</option>
          {[1, 2, 3, 4, 5, 6, 7].map((d) => (
            <option key={d} value={d}>
              {DIFFICULTY_LABELS[d].label}
            </option>
          ))}
        </select>

        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className="h-10 px-3 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] text-xs"
        >
          <option value="all">همه ۹ نوع سؤال</option>
          {Object.entries(QUESTION_TYPE_LABELS).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>

        <label className="flex items-center gap-2 text-xs font-medium cursor-pointer px-2">
          <input
            type="checkbox"
            checked={hallidayOnly}
            onChange={(e) => setHallidayOnly(e.target.checked)}
            className="w-4 h-4 accent-blue-600 rounded"
          />
          الهام‌گرفته از هالیدی
        </label>

        <button
          type="button"
          onClick={loadQuestions}
          className="h-10 px-3 rounded-xl border border-[var(--border-subtle)] hover:border-blue-500 text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" /> به‌روزرسانی لیست ({toPersianDigits(questions.length)})
        </button>
      </div>

      {/* Question Cards */}
      {loading ? (
        <div className="flex items-center justify-center py-20 gap-2 text-sm text-[var(--text-muted)]">
          <Loader2 className="w-5 h-5 animate-spin text-blue-500" />
          در حال بارگذاری سؤالات...
        </div>
      ) : questions.length === 0 ? (
        <div className="academy-card rounded-2xl p-10 text-center space-y-3">
          <div className="text-sm text-[var(--text-muted)]">
            سؤالی با این ترکیب فیلتر در بانک فعلی پیدا نشد.
          </div>
          <button
            type="button"
            onClick={handleGenerateNew}
            className="px-5 py-2.5 rounded-xl bg-blue-600 text-white text-xs font-bold cursor-pointer"
          >
            همین الان یک سؤال جدید با این مشخصات بساز
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {questions.map((q) => {
            const diffInfo = DIFFICULTY_LABELS[q.difficulty] ?? DIFFICULTY_LABELS[3];
            const picked = selectedOptions[q.id];
            const solOpen = expandedSolutions[q.id];
            return (
              <article key={q.id} className="academy-card rounded-2xl p-4 sm:p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${diffInfo.badgeClass}`}>
                      {diffInfo.label}
                    </span>
                    <span className="text-[10px] font-semibold px-2.5 py-0.5 rounded-full bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)]">
                      {QUESTION_TYPE_LABELS[q.questionType] ?? q.questionType}
                    </span>
                    {q.topic && (
                      <span className="text-[10px] font-medium px-2.5 py-0.5 rounded-full bg-blue-500/10 text-blue-600 dark:text-cyan-300">
                        {q.topic.titleFa}
                      </span>
                    )}
                    {q.isHallidayInspired && (
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-cyan-500/10 text-cyan-700 dark:text-cyan-300">
                        هالیدی-الهام
                      </span>
                    )}
                    {q.isAiGenerated && (
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-300">
                        تولید هوشمند
                      </span>
                    )}
                  </div>
                  <span className="text-[10px] text-[var(--text-muted)]">{q.sourceRef}</span>
                </div>

                {/* Stem */}
                <div className="text-sm sm:text-base leading-8 font-medium">
                  <MathText text={q.stemFa} />
                </div>

                {/* MCQ Options */}
                {q.options && q.options.length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                    {q.options.map((opt) => {
                      const isPicked = picked === opt.key;
                      const isCorrect = picked && opt.key === q.correctOption;
                      const isWrong = isPicked && opt.key !== q.correctOption;
                      return (
                        <button
                          key={opt.key}
                          type="button"
                          onClick={() => setSelectedOptions((p) => ({ ...p, [q.id]: opt.key }))}
                          className={`p-3 rounded-xl border text-xs sm:text-sm flex items-center gap-2 transition-all cursor-pointer ${
                            isCorrect
                              ? "border-emerald-500 bg-emerald-500/15 font-bold"
                              : isWrong
                              ? "border-rose-500 bg-rose-500/15"
                              : isPicked
                              ? "border-blue-500 bg-blue-500/10"
                              : "border-[var(--border-subtle)] bg-[var(--bg-surface-muted)]/50 hover:border-blue-500"
                          }`}
                        >
                          <span className="w-6 h-6 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] flex items-center justify-center text-[11px] font-bold shrink-0">
                            {opt.key}
                          </span>
                          <span className="truncate">
                            <MathText text={opt.text} />
                          </span>
                          {isCorrect && <CheckCircle2 className="w-4 h-4 text-emerald-500 mr-auto shrink-0" />}
                          {isWrong && <XCircle className="w-4 h-4 text-rose-500 mr-auto shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                )}

                {/* Actions */}
                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[var(--border-subtle)]">
                  <button
                    type="button"
                    onClick={() => setExpandedSolutions((p) => ({ ...p, [q.id]: !p[q.id] }))}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600/10 hover:bg-blue-600/20 text-blue-700 dark:text-cyan-300 text-xs font-bold cursor-pointer"
                  >
                    <BookOpen className="w-3.5 h-3.5" />
                    {solOpen ? "بستن راه‌حل تشریحی" : "نمایش راه‌حل، فرمول‌ها و روش جایگزین"}
                  </button>
                  <Link
                    href={`/grader?questionId=${q.id}`}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[var(--border-subtle)] hover:border-rose-500 text-xs font-semibold"
                  >
                    <CheckSquare className="w-3.5 h-3.5 text-rose-500" />
                    ارسال پاسخ من برای تصحیح هوشمند
                  </Link>
                </div>

                {/* Expanded Solution */}
                {solOpen && (
                  <div className="rounded-2xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] p-4 space-y-4 text-xs sm:text-sm">
                    <div className="space-y-2">
                      <div className="font-bold text-emerald-600 dark:text-emerald-400">
                        راه‌حل تشریحی مرحله‌به‌مرحله:
                      </div>
                      {q.solutionSteps.map((st, idx) => (
                        <div key={idx} className="space-y-1">
                          <div>
                            {toPersianDigits(idx + 1)}. <MathText text={st.step} />
                          </div>
                          {st.math && <MathFormula latex={st.math} display />}
                          {st.note && (
                            <div className="text-[11px] text-[var(--text-muted)]">نکته: {st.note}</div>
                          )}
                        </div>
                      ))}
                    </div>

                    {q.formulasUsed?.length > 0 && (
                      <div className="space-y-1">
                        <div className="font-bold text-blue-600 dark:text-cyan-400 text-xs">فرمول‌های استفاده‌شده:</div>
                        <div className="flex flex-wrap gap-2">
                          {q.formulasUsed.map((f, i) => (
                            <span key={i} className="px-2.5 py-1 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs">
                              <MathFormula latex={f} />
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    {q.alternativeMethodFa && (
                      <div className="p-3 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-xs leading-6 flex gap-2">
                        <GitBranch className="w-4 h-4 text-indigo-500 shrink-0 mt-0.5" />
                        <div>
                          <strong className="text-indigo-600 dark:text-indigo-300">روش حل جایگزین: </strong>
                          <MathText text={q.alternativeMethodFa} />
                        </div>
                      </div>
                    )}

                    {q.keyTipsFa && (
                      <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs leading-6 flex gap-2">
                        <Lightbulb className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                        <div>
                          <strong className="text-amber-700 dark:text-amber-300">نکته کلیدی: </strong>
                          <MathText text={q.keyTipsFa} />
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
