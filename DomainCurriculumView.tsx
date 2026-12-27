"use client";

import React, { useEffect, useState, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Search,
  Sparkles,
  BookOpen,
  CheckCircle2,
  Clock,
  ChevronLeft,
  Loader2,
  Plus,
  Layers,
} from "lucide-react";
import { MathFormula } from "@/components/ui/MathText";
import { DIFFICULTY_LABELS, HALLIDAY_STAGES, toPersianDigits } from "@/lib/utils";
import type { HallidayAlignment } from "@/db/schema";

interface TopicLesson {
  id: number;
  slug: string;
  titleFa: string;
  difficulty: number;
  stageIndex: number;
  estimatedMinutes: number;
  isAiGenerated: boolean;
  progress: { masteryScore: number; status: string } | null;
}

interface TopicItem {
  id: number;
  slug: string;
  titleFa: string;
  descriptionFa: string;
  orderIndex: number;
  hallidayRef: string;
  hallidayAlignment: HallidayAlignment | null;
  keyFormulasLatex: string[];
  difficulty: number;
  lessons: TopicLesson[];
  masteryScore: number;
}

interface DomainItem {
  id: number;
  slug: string;
  titleFa: string;
  subtitleFa: string;
  topics: TopicItem[];
}

export function DomainCurriculumView({
  domainFilter,
  pageTitle,
  pageSubtitle,
  hallidayMode = false,
}: {
  domainFilter?: string;
  pageTitle: string;
  pageSubtitle: string;
  hallidayMode?: boolean;
}) {
  const router = useRouter();
  const [domains, setDomains] = useState<DomainItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [diffFilter, setDiffFilter] = useState("all");
  const [genOpen, setGenOpen] = useState(false);
  const [genTopicSlug, setGenTopicSlug] = useState("");
  const [genTitle, setGenTitle] = useState("");
  const [genDifficulty, setGenDifficulty] = useState(3);
  const [genLoading, setGenLoading] = useState(false);

  async function load() {
    setLoading(true);
    try {
      const url = domainFilter
        ? `/api/curriculum?domain=${encodeURIComponent(domainFilter)}`
        : "/api/curriculum";
      const res = await fetch(url, { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setDomains(data.domains ?? []);
        const firstTopic = data.domains?.[0]?.topics?.[0]?.slug;
        if (firstTopic && !genTopicSlug) setGenTopicSlug(firstTopic);
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [domainFilter]);

  const allTopics = useMemo(() => domains.flatMap((d) => d.topics), [domains]);

  const filteredDomains = useMemo(() => {
    const q = search.trim().toLowerCase();
    return domains
      .map((d) => ({
        ...d,
        topics: d.topics.filter((t) => {
          const matchesQ =
            !q || `${t.titleFa} ${t.descriptionFa} ${t.hallidayRef}`.toLowerCase().includes(q);
          const matchesDiff =
            diffFilter === "all" || t.difficulty === Number(diffFilter);
          return matchesQ && matchesDiff;
        }),
      }))
      .filter((d) => d.topics.length > 0);
  }, [domains, search, diffFilter]);

  async function handleGenerateLesson(e: React.FormEvent) {
    e.preventDefault();
    if (!genTitle.trim() || !genTopicSlug) return;
    setGenLoading(true);
    try {
      const res = await fetch("/api/lessons", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          topicSlug: genTopicSlug,
          titleFa: genTitle.trim(),
          difficulty: genDifficulty,
          stageIndex: Math.min(5, Math.ceil(genDifficulty * 0.75)),
        }),
      });
      if (res.ok) {
        const data = await res.json();
        setGenOpen(false);
        setGenTitle("");
        router.push(`/lessons/${data.lesson.slug}`);
      }
    } finally {
      setGenLoading(false);
    }
  }

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <Link href="/" className="text-xs font-medium text-blue-600 dark:text-cyan-400 hover:underline inline-flex items-center gap-1">
            بازگشت به صفحه اصلی
          </Link>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">{pageTitle}</h1>
          <p className="text-sm text-[var(--text-muted)] max-w-2xl">{pageSubtitle}</p>
        </div>
        <button
          type="button"
          onClick={() => setGenOpen((p) => !p)}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-l from-blue-600 to-cyan-600 hover:from-blue-500 hover:to-cyan-500 text-white text-xs sm:text-sm font-bold shadow-sm cursor-pointer shrink-0"
        >
          <Sparkles className="w-4 h-4" />
          تولید درس جدید با PHYSICS AI
        </button>
      </div>

      {/* Dynamic AI Lesson Generator Drawer */}
      {genOpen && (
        <form
          onSubmit={handleGenerateLesson}
          className="academy-card rounded-2xl p-5 space-y-4 border-blue-500/40"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-sm flex items-center gap-2">
              <Plus className="w-4 h-4 text-cyan-400" />
              ساخت درس جدید ۹‌بخشی (نامحدود)
            </h2>
            <span className="text-[11px] text-amber-500">ذخیره خودکار در PostgreSQL</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <select
              value={genTopicSlug}
              onChange={(e) => setGenTopicSlug(e.target.value)}
              className="h-10 px-3 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] text-sm"
            >
              {allTopics.map((t) => (
                <option key={t.slug} value={t.slug}>
                  {t.titleFa}
                </option>
              ))}
            </select>
            <input
              required
              value={genTitle}
              onChange={(e) => setGenTitle(e.target.value)}
              placeholder="عنوان درس (مثلاً: تقارن در مدارهای مکعبی)"
              className="h-10 px-3 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] text-sm"
            />
            <select
              value={genDifficulty}
              onChange={(e) => setGenDifficulty(Number(e.target.value))}
              className="h-10 px-3 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] text-sm"
            >
              {[1, 2, 3, 4, 5, 6, 7].map((d) => (
                <option key={d} value={d}>
                  {DIFFICULTY_LABELS[d].label}
                </option>
              ))}
            </select>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setGenOpen(false)}
              className="px-4 py-2 rounded-xl border border-[var(--border-subtle)] text-xs font-medium cursor-pointer"
            >
              انصراف
            </button>
            <button
              type="submit"
              disabled={genLoading}
              className="px-5 py-2 rounded-xl bg-blue-600 text-white text-xs font-bold cursor-pointer disabled:opacity-60 inline-flex items-center gap-2"
            >
              {genLoading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              تولید و باز کردن درس
            </button>
          </div>
        </form>
      )}

      {/* Halliday 5-stage Banner */}
      {hallidayMode && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
          {HALLIDAY_STAGES.map((st) => (
            <div
              key={st.stage}
              className="academy-card rounded-2xl p-3.5 border-blue-500/20 space-y-1.5"
            >
              <span className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-gradient-to-br from-blue-600 to-cyan-500 text-white text-xs font-bold">
                {toPersianDigits(st.stage)}
              </span>
              <div className="text-xs font-bold leading-snug">{st.title}</div>
            </div>
          ))}
        </div>
      )}

      {/* Search & Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[var(--text-muted)] absolute right-3 top-3" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="جست‌وجو در سرفصل‌ها و منابع..."
            className="w-full h-10 pr-9 pl-3 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-sm focus:outline-none focus:border-blue-500"
          />
        </div>
        <select
          value={diffFilter}
          onChange={(e) => setDiffFilter(e.target.value)}
          className="h-10 px-3 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-sm"
        >
          <option value="all">همه سطوح دشواری</option>
          {[1, 2, 3, 4, 5, 6, 7].map((d) => (
            <option key={d} value={d}>
              {DIFFICULTY_LABELS[d].label}
            </option>
          ))}
        </select>
      </div>

      {/* Content */}
      {loading ? (
        <div className="flex items-center justify-center py-20 text-sm text-[var(--text-muted)] gap-2">
          <Loader2 className="w-5 h-5 animate-spin text-blue-500" />
          در حال بارگذاری سرفصل‌ها از پایگاه داده...
        </div>
      ) : filteredDomains.length === 0 ? (
        <div className="academy-card rounded-2xl p-10 text-center text-sm text-[var(--text-muted)]">
          مبحثی مطابق با فیلتر جست‌وجو یافت نشد.
        </div>
      ) : (
        <div className="space-y-8">
          {filteredDomains.map((domain) => (
            <section key={domain.id} className="space-y-4">
              <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-2.5">
                <div>
                  <h2 className="text-lg sm:text-xl font-extrabold flex items-center gap-2">
                    <Layers className="w-5 h-5 text-blue-500" />
                    {domain.titleFa}
                  </h2>
                  <p className="text-xs text-[var(--text-muted)]">{domain.subtitleFa}</p>
                </div>
                <span className="text-xs font-bold text-[var(--text-muted)] tabular-nums">
                  {toPersianDigits(domain.topics.length)} سرفصل
                </span>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {domain.topics.map((topic) => {
                  const diffInfo = DIFFICULTY_LABELS[topic.difficulty] ?? DIFFICULTY_LABELS[2];
                  return (
                    <div
                      key={topic.id}
                      className="academy-card rounded-2xl p-4 sm:p-5 flex flex-col justify-between gap-4"
                    >
                      <div className="space-y-2.5">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <h3 className="font-bold text-sm sm:text-base">{topic.titleFa}</h3>
                            <div className="text-[11px] text-[var(--text-muted)] mt-0.5">
                              مرجع: {topic.hallidayRef}
                            </div>
                          </div>
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-full border shrink-0 ${diffInfo.badgeClass}`}
                          >
                            {diffInfo.label}
                          </span>
                        </div>

                        <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                          {topic.descriptionFa}
                        </p>

                        {topic.keyFormulasLatex?.[0] && (
                          <MathFormula latex={topic.keyFormulasLatex[0]} display className="py-2 text-sm" />
                        )}

                        {hallidayMode && topic.hallidayAlignment && (
                          <div className="rounded-xl bg-[var(--bg-surface-muted)] p-3 text-[11px] space-y-1.5 border border-[var(--border-subtle)]">
                            <div>
                              <strong className="text-blue-600 dark:text-cyan-400">ضروری از هالیدی:</strong>{" "}
                              {topic.hallidayAlignment.required}
                            </div>
                            <div>
                              <strong className="text-amber-600 dark:text-amber-400">اهمیت المپیادی:</strong>{" "}
                              {topic.hallidayAlignment.olympiadFocus}
                            </div>
                            <div>
                              <strong className="text-rose-600 dark:text-rose-400">فراتر از هالیدی:</strong>{" "}
                              {topic.hallidayAlignment.beyondHalliday}
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Topic Lessons & Actions */}
                      <div className="space-y-2 pt-3 border-t border-[var(--border-subtle)]">
                        {topic.lessons.length > 0 ? (
                          topic.lessons.map((les) => (
                            <Link
                              key={les.id}
                              href={`/lessons/${les.slug}`}
                              className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-[var(--bg-surface-muted)] hover:bg-blue-500/10 border border-transparent hover:border-blue-500/30 transition-all text-xs"
                            >
                              <div className="flex items-center gap-2 min-w-0">
                                {les.progress?.status === "completed" ? (
                                  <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                                ) : (
                                  <BookOpen className="w-4 h-4 text-blue-500 shrink-0" />
                                )}
                                <span className="font-semibold truncate">{les.titleFa}</span>
                              </div>
                              <div className="flex items-center gap-2 shrink-0 text-[11px] text-[var(--text-muted)]">
                                <span className="hidden sm:inline-flex items-center gap-1">
                                  <Clock className="w-3 h-3" /> {toPersianDigits(les.estimatedMinutes)} دقیقه
                                </span>
                                <ChevronLeft className="w-4 h-4 text-blue-500" />
                              </div>
                            </Link>
                          ))
                        ) : (
                          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                            <button
                              type="button"
                              onClick={() => {
                                setGenTopicSlug(topic.slug);
                                setGenTitle(`آموزش جامع ${topic.titleFa}`);
                                setGenDifficulty(topic.difficulty);
                                setGenOpen(true);
                                window.scrollTo({ top: 0, behavior: "smooth" });
                              }}
                              className="text-blue-600 dark:text-cyan-400 font-semibold hover:underline inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Sparkles className="w-3.5 h-3.5" /> تولید درس ۹‌بخشی برای این مبحث
                            </button>
                            <Link
                              href={`/questions?topic=${topic.slug}`}
                              className="text-[var(--text-muted)] hover:text-amber-500"
                            >
                              ورود به تمرین‌های مبحث ←
                            </Link>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
