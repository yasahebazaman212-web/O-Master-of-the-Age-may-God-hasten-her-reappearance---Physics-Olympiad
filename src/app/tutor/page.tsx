"use client";

import React, { useEffect, useState, useRef, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  Bot,
  Send,
  Paperclip,
  Plus,
  Loader2,
  BookMarked,
  AlertTriangle,
  ShieldCheck,
  Lightbulb,
  Sparkles,
  MessageSquare,
} from "lucide-react";
import { MathText } from "@/components/ui/MathText";
import { LatexToolbar } from "@/components/ui/LatexToolbar";
import { PERSONAS } from "@/lib/utils";
import { useApp } from "@/components/layout/ThemeProvider";
import type { ChatMessageMeta } from "@/db/schema";

interface MsgItem {
  id: number;
  role: "user" | "assistant";
  content: string;
  attachmentMeta?: { name: string; type: string; size: number } | null;
  metadata?: ChatMessageMeta | null;
}

interface ThreadItem {
  id: number;
  titleFa: string;
  persona: string;
}

function TutorWorkspace() {
  const { aiStatus, user } = useApp();
  const searchParams = useSearchParams();
  const initialPrompt = searchParams.get("prompt") || "";

  const [threads, setThreads] = useState<ThreadItem[]>([]);
  const [activeThreadId, setActiveThreadId] = useState<number | null>(null);
  const [persona, setPersona] = useState<string>("physics_prof");
  const [messages, setMessages] = useState<MsgItem[]>([]);
  const [input, setInput] = useState(initialPrompt);
  const [hintsOnly, setHintsOnly] = useState(false);
  const [sending, setSending] = useState(false);
  const [attachment, setAttachment] = useState<{ name: string; type: string; size: number } | null>(null);
  const [showLatex, setShowLatex] = useState(false);

  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetch("/api/tutor/threads", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        if (Array.isArray(d.threads)) {
          setThreads(d.threads);
        }
      })
      .catch(() => {});
  }, [user]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, sending]);

  async function selectThread(t: ThreadItem) {
    setActiveThreadId(t.id);
    setPersona(t.persona);
    const res = await fetch(`/api/tutor/chat?threadId=${t.id}`, { cache: "no-store" });
    if (res.ok) {
      const data = await res.json();
      setMessages(data.messages ?? []);
    }
  }

  async function sendMessage(
    customText?: string,
    depthMode?: "normal" | "simpler" | "deeper" | "similar_question" | "check_solution",
    overrideHints?: boolean
  ) {
    const text = (customText ?? input).trim();
    if (!text || sending) return;
    setSending(true);
    if (!customText) setInput("");

    const tempId = Date.now();
    setMessages((prev) => [
      ...prev,
      { id: tempId, role: "user", content: text, attachmentMeta: attachment },
    ]);

    try {
      const res = await fetch("/api/tutor/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          threadId: activeThreadId,
          persona,
          message: text,
          hintsOnly: overrideHints ?? hintsOnly,
          depthMode: depthMode ?? "normal",
          attachmentMeta: attachment,
        }),
      });
      setAttachment(null);
      if (res.ok) {
        const data = await res.json();
        if (data.threadId && data.threadId !== activeThreadId) {
          setActiveThreadId(data.threadId);
          setThreads((prev) => [
            { id: data.threadId, titleFa: text.slice(0, 40), persona },
            ...prev.filter((x) => x.id !== data.threadId),
          ]);
        }
        setMessages((prev) => [
          ...prev.filter((m) => m.id !== tempId),
          data.userMsg,
          data.assistantMsg,
        ]);
      }
    } finally {
      setSending(false);
    }
  }

  const activePersona = PERSONAS.find((p) => p.id === persona) ?? PERSONAS[0];

  return (
    <div className="max-w-7xl mx-auto space-y-4">
      {/* Top Status Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold flex items-center gap-2">
            <Bot className="w-6 h-6 text-cyan-500" />
            PHYSICS AI — معلم خصوصی هوش مصنوعی
          </h1>
          <p className="text-xs text-[var(--text-muted)] mt-0.5">
            مبتنی بر پایگاه دانش RAG، ۸ شخصیت آموزشی تخصصی و هدایت استدلالی بدون لو دادن پاسخ نهایی.
          </p>
        </div>

        <div
          className={`rounded-xl px-3 py-2 text-[11px] font-semibold border inline-flex items-center gap-2 ${
            aiStatus?.connected
              ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-300"
              : "bg-amber-500/10 border-amber-500/30 text-amber-700 dark:text-amber-300"
          }`}
        >
          {aiStatus?.connected ? (
            <ShieldCheck className="w-4 h-4 shrink-0" />
          ) : (
            <AlertTriangle className="w-4 h-4 shrink-0" />
          )}
          <span>
            {aiStatus?.connected
              ? `متصل به ${aiStatus.provider} (${aiStatus.model})`
              : "حالت موتور علمی داخلی / آزمایشی (بدون کلید API خارجی)"}
          </span>
        </div>
      </div>

      {/* 8 Persona Selector */}
      <div className="flex overflow-x-auto gap-2 pb-1">
        {PERSONAS.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => setPersona(p.id)}
            className={`px-3 py-2 rounded-xl border text-right shrink-0 transition-all cursor-pointer ${
              persona === p.id
                ? "border-blue-500 bg-blue-500/10 shadow-sm"
                : "border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-blue-400"
            }`}
          >
            <div className="text-xs font-bold whitespace-nowrap">{p.title}</div>
            <div className="text-[10px] text-[var(--text-muted)] max-w-[155px] truncate">
              {p.subtitle}
            </div>
          </button>
        ))}
      </div>

      {/* Main Split Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
        {/* Threads Sidebar */}
        <aside className="academy-card rounded-2xl p-3 space-y-3 lg:h-[600px] flex flex-col">
          <button
            type="button"
            onClick={() => {
              setActiveThreadId(null);
              setMessages([]);
            }}
            className="w-full py-2.5 px-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" /> گفت‌وگوی جدید
          </button>

          <div className="flex-1 overflow-y-auto space-y-1.5">
            {threads.length === 0 ? (
              <div className="text-[11px] text-[var(--text-muted)] p-3 text-center leading-6">
                {user
                  ? "هنوز گفت‌وگویی ذخیره نشده است."
                  : "در حالت مهمان هستید؛ گفت‌وگو کار می‌کند اما برای ذخیره تاریخچه وارد حساب شوید."}
              </div>
            ) : (
              threads.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => selectThread(t)}
                  className={`w-full text-right p-2.5 rounded-xl text-xs transition-all cursor-pointer flex items-center gap-2 ${
                    activeThreadId === t.id
                      ? "bg-blue-500/15 text-blue-700 dark:text-cyan-300 font-bold"
                      : "hover:bg-[var(--bg-surface-muted)]"
                  }`}
                >
                  <MessageSquare className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">{t.titleFa}</span>
                </button>
              ))
            )}
          </div>

          <Link
            href="/library"
            className="text-[11px] text-center py-2 rounded-xl border border-[var(--border-subtle)] hover:border-blue-500 text-[var(--text-secondary)] font-medium"
          >
            مدیریت منابع پایگاه دانش RAG ←
          </Link>
        </aside>

        {/* Chat Area */}
        <section className="lg:col-span-3 academy-card rounded-2xl flex flex-col lg:h-[600px] overflow-hidden">
          {/* Chat Header */}
          <div className="px-4 py-3 border-b border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-2 bg-[var(--bg-surface-muted)]/50">
            <div>
              <div className="font-bold text-sm">{activePersona.title}</div>
              <div className="text-[11px] text-[var(--text-muted)]">{activePersona.subtitle}</div>
            </div>
            <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer px-3 py-1.5 rounded-xl border border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300">
              <input
                type="checkbox"
                checked={hintsOnly}
                onChange={(e) => setHintsOnly(e.target.checked)}
                className="accent-amber-500"
              />
              <Lightbulb className="w-3.5 h-3.5" />
              راهنمایی بدون لو دادن جواب
            </label>
          </div>

          {/* Messages Feed */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4 min-h-[320px]">
            {messages.length === 0 && (
              <div className="h-full flex flex-col items-center justify-center text-center py-10 space-y-4">
                <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-blue-600 to-cyan-500 text-white flex items-center justify-center shadow-lg">
                  <Sparkles className="w-7 h-7" />
                </div>
                <div className="space-y-1 max-w-md">
                  <h3 className="font-bold text-base">پرسش فیزیکی یا ریاضی خود را بپرسید</h3>
                  <p className="text-xs text-[var(--text-muted)] leading-6">
                    می‌توانید سؤال مفهومی بپرسید، فرمول با LaTeX تایپ کنید، تصویر/PDF ضمیمه کنید یا روی یکی از نمونه پرسش‌ها کلیک کنید:
                  </p>
                </div>
                <div className="flex flex-wrap justify-center gap-2 max-w-xl">
                  {[
                    "چرا روی سطح شیب‌دار نیروی عمودی برابر mg cos θ است؟",
                    "قانون گاوس کی کاربرد محاسباتی دارد؟",
                    "کاربرد مشتق در سرعت و شتاب لحظه‌ای چیست؟",
                    "تکنیک تقارن در مدارهای کیرشهف را توضیح بده",
                  ].map((sample) => (
                    <button
                      key={sample}
                      type="button"
                      onClick={() => sendMessage(sample)}
                      className="px-3 py-1.5 rounded-xl bg-[var(--bg-surface-muted)] hover:border-blue-500 border border-[var(--border-subtle)] text-xs cursor-pointer transition-colors"
                    >
                      {sample}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {messages.map((m) => (
              <div
                key={m.id}
                className={`flex ${m.role === "user" ? "justify-start" : "justify-end"}`}
              >
                <div
                  className={`max-w-[92%] sm:max-w-[82%] rounded-2xl p-3.5 sm:p-4 text-xs sm:text-sm leading-7 space-y-2.5 ${
                    m.role === "user"
                      ? "bg-blue-600 text-white rounded-tr-sm"
                      : "bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] rounded-tl-sm"
                  }`}
                >
                  {m.attachmentMeta && (
                    <div className="text-[11px] bg-black/15 px-2.5 py-1 rounded-lg inline-flex items-center gap-1.5">
                      <Paperclip className="w-3 h-3" /> {m.attachmentMeta.name}
                    </div>
                  )}

                  <div className="whitespace-pre-wrap">
                    <MathText text={m.content} />
                  </div>

                  {/* RAG Sources & Confidence Meta */}
                  {m.role === "assistant" && m.metadata && (
                    <div className="pt-2 border-t border-[var(--border-subtle)] space-y-2 text-[11px]">
                      {m.metadata.sources && m.metadata.sources.length > 0 && (
                        <div className="flex flex-wrap items-center gap-1.5">
                          <BookMarked className="w-3.5 h-3.5 text-cyan-500" />
                          {m.metadata.sources.map((src, i) => (
                            <span
                              key={i}
                              className="px-2 py-0.5 rounded-md bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[10px]"
                            >
                              {src.title} ({src.chapterRef})
                            </span>
                          ))}
                        </div>
                      )}
                      {m.metadata.confidenceNote && (
                        <div className="text-[10px] text-[var(--text-muted)]">
                          {m.metadata.confidenceNote}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            ))}

            {sending && (
              <div className="flex justify-end">
                <div className="rounded-2xl px-4 py-3 bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] text-xs flex items-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin text-cyan-500" />
                  در حال بازیابی پایگاه دانش RAG و تولید پاسخ علمی...
                </div>
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          {/* 5 Quick Pedagogical Action Chips */}
          <div className="px-3 py-2 border-t border-[var(--border-subtle)] flex overflow-x-auto gap-1.5 bg-[var(--bg-surface-muted)]/30">
            {[
              { label: "توضیح ساده‌تر", mode: "simpler" as const, prompt: "همین مفهوم را خیلی ساده‌تر و شهودی‌تر توضیح بده." },
              { label: "توضیح عمیق‌تر", mode: "deeper" as const, prompt: "این مبحث را عمیق‌تر و در سطح المپیاد فیزیک بررسی کن." },
              { label: "ساخت سؤال مشابه", mode: "similar_question" as const, prompt: "یک سؤال مشابه برای رفع ضعف من طراحی کن." },
              { label: "بررسی راه‌حل من", mode: "check_solution" as const, prompt: "می‌خواهم راه‌حل خود را بفرستم تا مرحله‌به‌مرحله بررسی کنی." },
              { label: "راهنمایی بدون جواب", mode: "normal" as const, prompt: "فقط یک راهنمایی کوچک بده و جواب نهایی را لو نده.", hint: true },
            ].map((chip) => (
              <button
                key={chip.label}
                type="button"
                disabled={sending}
                onClick={() => sendMessage(chip.prompt, chip.mode, chip.hint)}
                className="px-2.5 py-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-blue-500 text-[11px] font-semibold whitespace-nowrap cursor-pointer shrink-0"
              >
                {chip.label}
              </button>
            ))}
          </div>

          {/* Composer */}
          <div className="p-3 border-t border-[var(--border-subtle)] space-y-2">
            {showLatex && (
              <LatexToolbar
                value={input}
                onInsert={(snip) => setInput((p) => `${p} ${snip}`)}
              />
            )}
            {attachment && (
              <div className="text-[11px] flex items-center justify-between bg-blue-500/10 border border-blue-500/20 px-3 py-1.5 rounded-lg">
                <span>فایل پیوست: {attachment.name}</span>
                <button type="button" onClick={() => setAttachment(null)} className="text-rose-500 cursor-pointer">
                  حذف
                </button>
              </div>
            )}
            <div className="flex items-end gap-2">
              <label className="p-2.5 rounded-xl border border-[var(--border-subtle)] hover:border-blue-500 cursor-pointer shrink-0" title="پیوست تصویر سؤال یا فایل PDF">
                <Paperclip className="w-4 h-4 text-[var(--text-secondary)]" />
                <input
                  type="file"
                  accept="image/*,.pdf,.txt"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) {
                      setAttachment({ name: f.name, type: f.type, size: f.size });
                    }
                  }}
                />
              </label>

              <button
                type="button"
                onClick={() => setShowLatex((p) => !p)}
                className={`px-2.5 py-2.5 rounded-xl border text-xs font-mono-math font-bold cursor-pointer shrink-0 ${
                  showLatex ? "border-blue-500 bg-blue-500/15 text-blue-600" : "border-[var(--border-subtle)]"
                }`}
                title="ابزار تایپ فرمول LaTeX"
              >
                ∑
              </button>

              <textarea
                rows={1}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    sendMessage();
                  }
                }}
                placeholder="سؤال یا راه‌حل خود را بنویسید... (Enter برای ارسال)"
                className="flex-1 max-h-28 p-2.5 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] text-sm focus:outline-none focus:border-blue-500 resize-none"
              />

              <button
                type="button"
                disabled={sending || !input.trim()}
                onClick={() => sendMessage()}
                className="p-2.5 px-4 rounded-xl bg-gradient-to-l from-blue-600 to-cyan-600 text-white font-bold cursor-pointer disabled:opacity-50 shrink-0"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}

export default function TutorPage() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center py-20 gap-2 text-sm text-[var(--text-muted)]">
          <Loader2 className="w-5 h-5 animate-spin text-blue-500" /> در حال آماده‌سازی معلم هوش مصنوعی...
        </div>
      }
    >
      <TutorWorkspace />
    </Suspense>
  );
}
