"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  FolderKanban,
  Plus,
  Loader2,
  ShieldCheck,
  AlertTriangle,
  BookOpen,
  CheckCircle2,
} from "lucide-react";
import { MathFormula } from "@/components/ui/MathText";
import type { AiEngineStatus } from "@/lib/ai-engine";

interface SourceRow {
  id: number;
  titleFa: string;
  sourceType: string;
  domainSlug: string;
  chapterRef: string | null;
  edition: string | null;
  contentFa: string;
  formulasLatex: string[];
  tags: string[];
  verified: boolean;
}

export default function LibraryPage() {
  const [sources, setSources] = useState<SourceRow[]>([]);
  const [aiStatus, setAiStatus] = useState<AiEngineStatus | null>(null);
  const [loading, setLoading] = useState(true);

  // Add source form
  const [formOpen, setFormOpen] = useState(false);
  const [titleFa, setTitleFa] = useState("");
  const [sourceType, setSourceType] = useState<"book" | "note" | "pdf_text" | "formula" | "exam_question" | "olympiad_archive">("note");
  const [domainSlug, setDomainSlug] = useState("mechanics");
  const [chapterRef, setChapterRef] = useState("");
  const [contentFa, setContentFa] = useState("");
  const [formulaText, setFormulaText] = useState("");
  const [tagsText, setTagsText] = useState("");
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState("");

  async function load() {
    setLoading(true);
    try {
      const res = await fetch("/api/knowledge", { cache: "no-store" });
      if (res.ok) {
        const d = await res.json();
        setSources(d.sources ?? []);
        setAiStatus(d.aiStatus ?? null);
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMsg("");
    try {
      const res = await fetch("/api/knowledge", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          titleFa,
          sourceType,
          domainSlug,
          chapterRef,
          contentFa,
          formulasLatex: formulaText.split(";").map((s) => s.trim()).filter(Boolean),
          tags: tagsText.split(/[،,]/).map((s) => s.trim()).filter(Boolean),
        }),
      });
      const d = await res.json();
      if (res.ok) {
        setSources((prev) => [d.source, ...prev]);
        setFormOpen(false);
        setTitleFa("");
        setContentFa("");
        setFormulaText("");
        setTagsText("");
        setChapterRef("");
        setMsg("منبع علمی جدید با موفقیت به پایگاه دانش RAG افزوده شد و فوراً در معلم هوش مصنوعی قابل بازیابی است.");
      } else {
        setMsg(d.error || "خطا در افزودن منبع");
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <Link href="/" className="text-xs text-blue-600 dark:text-cyan-400 hover:underline">
            ← بازگشت به خانه
          </Link>
          <h1 className="text-2xl sm:text-3xl font-extrabold mt-1 flex items-center gap-2">
            <FolderKanban className="w-7 h-7 text-purple-500" />
            منابع، کتابخانه و مدیریت پایگاه دانش RAG
          </h1>
          <p className="text-sm text-[var(--text-muted)] mt-1">
            افزودن کتاب، جزوه، متن PDF، فرمول و سؤالات المپیادی برای استفاده مستقیم توسط موتور مرکزی PHYSICS AI.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setFormOpen((p) => !p)}
          className="px-5 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs sm:text-sm font-bold cursor-pointer inline-flex items-center gap-2 shrink-0"
        >
          <Plus className="w-4 h-4" /> افزودن منبع علمی جدید
        </button>
      </div>

      {/* Real AI Connectivity Status Panel */}
      {aiStatus && (
        <div
          className={`rounded-2xl p-4 sm:p-5 border space-y-1.5 ${
            aiStatus.connected
              ? "bg-emerald-500/10 border-emerald-500/30"
              : "bg-amber-500/10 border-amber-500/30"
          }`}
        >
          <div className="font-bold text-sm flex items-center gap-2">
            {aiStatus.connected ? (
              <ShieldCheck className="w-5 h-5 text-emerald-500" />
            ) : (
              <AlertTriangle className="w-5 h-5 text-amber-500" />
            )}
            وضعیت واقعی موتور هوش مصنوعی: {aiStatus.provider}
          </div>
          <p className="text-xs leading-6 text-[var(--text-secondary)]">{aiStatus.noticeFa}</p>
          {!aiStatus.connected && (
            <p className="text-[11px] font-mono-math text-[var(--text-muted)]">
              برای اتصال به LLM خارجی: متغیر OPENAI_API_KEY یا GEMINI_API_KEY را در محیط سرور تنظیم کنید.
            </p>
          )}
        </div>
      )}

      {msg && (
        <div className="rounded-xl bg-emerald-500/15 border border-emerald-500/30 p-3 text-xs text-emerald-700 dark:text-emerald-300 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" /> {msg}
        </div>
      )}

      {/* Add Form */}
      {formOpen && (
        <form onSubmit={handleAdd} className="academy-card rounded-3xl p-5 sm:p-6 space-y-4 border-purple-500/40">
          <h2 className="font-bold text-sm">افزودن منبع به پایگاه دانش RAG (PostgreSQL)</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <input
              required
              value={titleFa}
              onChange={(e) => setTitleFa(e.target.value)}
              placeholder="عنوان منبع (مثلاً: نکته تقارن خازن‌ها)"
              className="h-10 px-3 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] text-xs"
            />
            <select
              value={sourceType}
              onChange={(e) => setSourceType(e.target.value as typeof sourceType)}
              className="h-10 px-3 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] text-xs"
            >
              <option value="note">جزوه آموزشی</option>
              <option value="book">کتاب مرجع</option>
              <option value="pdf_text">متن استخراج‌شده از PDF</option>
              <option value="formula">فرمول و اثبات</option>
              <option value="exam_question">سؤال آزمون</option>
              <option value="olympiad_archive">آرشیو المپیاد</option>
            </select>
            <select
              value={domainSlug}
              onChange={(e) => setDomainSlug(e.target.value)}
              className="h-10 px-3 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] text-xs"
            >
              <option value="mechanics">مکانیک</option>
              <option value="em">الکتریسیته و مغناطیس</option>
              <option value="other">ترمودینامیک/امواج/اپتیک</option>
              <option value="math">ریاضیات فیزیک</option>
            </select>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <input
              value={chapterRef}
              onChange={(e) => setChapterRef(e.target.value)}
              placeholder="نام فصل / بخش (فقط اطلاعات بررسی‌شده)"
              className="h-10 px-3 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] text-xs"
            />
            <input
              value={tagsText}
              onChange={(e) => setTagsText(e.target.value)}
              placeholder="برچسب‌ها با ویرگول (مثلاً: خازن، انرژی، دی‌الکتریک)"
              className="h-10 px-3 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] text-xs"
            />
          </div>
          <input
            value={formulaText}
            onChange={(e) => setFormulaText(e.target.value)}
            dir="ltr"
            placeholder="فرمول‌های LaTeX با جداکننده ;  (مثلاً: C = Q/V ; U = \frac{1}{2}CV^2)"
            className="w-full h-10 px-3 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] text-xs font-mono-math text-left"
          />
          <textarea
            required
            rows={4}
            value={contentFa}
            onChange={(e) => setContentFa(e.target.value)}
            placeholder="متن علمی معتبر منبع..."
            className="w-full p-3 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] text-sm"
          />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setFormOpen(false)} className="px-4 py-2 rounded-xl border border-[var(--border-subtle)] text-xs cursor-pointer">
              انصراف
            </button>
            <button type="submit" disabled={saving} className="px-5 py-2 rounded-xl bg-purple-600 text-white text-xs font-bold cursor-pointer inline-flex items-center gap-2">
              {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              ذخیره در پایگاه دانش RAG
            </button>
          </div>
        </form>
      )}

      {/* Sources Grid */}
      {loading ? (
        <div className="flex items-center justify-center py-20 gap-2 text-sm text-[var(--text-muted)]">
          <Loader2 className="w-5 h-5 animate-spin text-purple-500" /> در حال بارگذاری منابع...
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {sources.map((src) => (
            <article key={src.id} className="academy-card rounded-2xl p-5 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  <BookOpen className="w-4 h-4 text-purple-500 shrink-0" />
                  <h3 className="font-bold text-sm">{src.titleFa}</h3>
                </div>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-purple-500/10 text-purple-600 dark:text-purple-300 shrink-0">
                  {src.domainSlug}
                </span>
              </div>
              <div className="text-[11px] text-[var(--text-muted)]">
                {src.edition} {src.chapterRef ? `— ${src.chapterRef}` : ""}
              </div>
              <p className="text-xs leading-6 text-[var(--text-secondary)]">{src.contentFa}</p>
              {src.formulasLatex?.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {src.formulasLatex.map((f, i) => (
                    <span key={i} className="px-2 py-1 rounded-lg bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] text-xs">
                      <MathFormula latex={f} />
                    </span>
                  ))}
                </div>
              )}
              {src.tags?.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {src.tags.map((tag) => (
                    <span key={tag} className="text-[10px] px-2 py-0.5 rounded-md bg-[var(--bg-surface-muted)] text-[var(--text-muted)]">
                      #{tag}
                    </span>
                  ))}
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
