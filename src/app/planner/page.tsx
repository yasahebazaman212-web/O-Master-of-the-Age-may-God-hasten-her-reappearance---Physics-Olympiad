"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { CalendarCheck, Sparkles, Loader2, CheckCircle2, Circle, Clock } from "lucide-react";
import { useApp } from "@/components/layout/ThemeProvider";
import { toPersianDigits } from "@/lib/utils";

interface PlanItem {
  id: number;
  blockType: string;
  titleFa: string;
  topicSlug: string | null;
  durationMinutes: number;
  isCompleted: boolean;
  priority: number;
  notesFa: string;
}

const BLOCK_LABELS: Record<string, { label: string; cls: string }> = {
  lesson: { label: "آموزش", cls: "bg-blue-500/15 text-blue-600 dark:text-cyan-300" },
  practice: { label: "حل مسئله", cls: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-300" },
  review: { label: "مرور", cls: "bg-sky-500/15 text-sky-600 dark:text-sky-300" },
  exam: { label: "آزمون", cls: "bg-orange-500/15 text-orange-600 dark:text-orange-300" },
  error_analysis: { label: "تحلیل اشتباه", cls: "bg-indigo-500/15 text-indigo-600 dark:text-indigo-300" },
  weak_topic: { label: "مبحث ضعیف", cls: "bg-rose-500/15 text-rose-600 dark:text-rose-300" },
};

export default function PlannerPage() {
  const { user, setAuthModalOpen } = useApp();
  const [plans, setPlans] = useState<PlanItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [freeMinutes, setFreeMinutes] = useState(120);
  const [guest, setGuest] = useState(false);

  async function loadPlans() {
    setLoading(true);
    try {
      const res = await fetch("/api/planner", { cache: "no-store" });
      if (res.ok) {
        const d = await res.json();
        setPlans(d.plans ?? []);
        setGuest(Boolean(d.guest));
        if (d.dailyFreeMinutes) setFreeMinutes(d.dailyFreeMinutes);
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadPlans();
  }, [user]);

  async function handleGenerate() {
    if (!user) {
      setAuthModalOpen(true);
      return;
    }
    setGenerating(true);
    try {
      const res = await fetch("/api/planner", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ dailyFreeMinutes: freeMinutes }),
      });
      if (res.ok) {
        const d = await res.json();
        setPlans(d.plans ?? []);
      }
    } finally {
      setGenerating(false);
    }
  }

  async function toggleDone(p: PlanItem) {
    setPlans((prev) =>
      prev.map((x) => (x.id === p.id ? { ...x, isCompleted: !x.isCompleted } : x))
    );
    await fetch("/api/planner", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: p.id, isCompleted: !p.isCompleted }),
    });
  }

  const completedCount = plans.filter((p) => p.isCompleted).length;
  const totalMins = plans.reduce((acc, p) => acc + p.durationMinutes, 0);

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <Link href="/" className="text-xs text-blue-600 dark:text-cyan-400 hover:underline">
            ← بازگشت به خانه
          </Link>
          <h1 className="text-2xl sm:text-3xl font-extrabold mt-1 flex items-center gap-2">
            <CalendarCheck className="w-7 h-7 text-emerald-500" />
            برنامه‌ریز هوشمند مطالعاتی
          </h1>
          <p className="text-sm text-[var(--text-muted)] mt-1">
            تولید پویای برنامه روزانه (آموزش، حل مسئله، مرور، آزمون، تحلیل اشتباهات و تمرین مباحث ضعیف) بر اساس زمان آزاد و عملکرد شما.
          </p>
        </div>
      </div>

      {/* Controls */}
      <div className="academy-card rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <label className="text-xs font-bold whitespace-nowrap">زمان آزاد امروز:</label>
          <select
            value={freeMinutes}
            onChange={(e) => setFreeMinutes(Number(e.target.value))}
            className="h-10 px-3 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] text-sm"
          >
            <option value={60}>۶۰ دقیقه (فشرده)</option>
            <option value={90}>۹۰ دقیقه</option>
            <option value={120}>۱۲۰ دقیقه (استاندارد)</option>
            <option value={180}>۱۸۰ دقیقه (المپیادی)</option>
            <option value={240}>۲۴۰ دقیقه (اردویی)</option>
          </select>
        </div>
        <button
          type="button"
          onClick={handleGenerate}
          disabled={generating}
          className="px-5 py-2.5 rounded-xl bg-gradient-to-l from-emerald-600 to-teal-600 text-white text-xs sm:text-sm font-bold cursor-pointer inline-flex items-center justify-center gap-2 disabled:opacity-60"
        >
          {generating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
          تولید / به‌روزرسانی هوشمند برنامه امروز
        </button>
      </div>

      {guest && (
        <div className="rounded-2xl bg-amber-500/10 border border-amber-500/30 p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
          <span>برای دریافت برنامه شخصی‌سازی‌شده و ذخیره دائمی تیک‌های انجام‌شده، وارد حساب کاربری شوید.</span>
          <button
            type="button"
            onClick={() => setAuthModalOpen(true)}
            className="px-4 py-2 rounded-xl bg-amber-500 text-slate-950 font-bold cursor-pointer"
          >
            ورود / حساب آزمایشی
          </button>
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center py-16 gap-2 text-sm text-[var(--text-muted)]">
          <Loader2 className="w-5 h-5 animate-spin text-emerald-500" /> در حال بارگذاری برنامه...
        </div>
      ) : plans.length > 0 ? (
        <div className="space-y-4">
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)] px-1">
            <span>
              پیشرفت امروز: <strong className="text-emerald-500 tabular-nums">{toPersianDigits(completedCount)} از {toPersianDigits(plans.length)}</strong> بخش
            </span>
            <span className="tabular-nums">مجموع زمان: {toPersianDigits(totalMins)} دقیقه</span>
          </div>
          <div className="space-y-3">
            {plans.map((p) => {
              const b = BLOCK_LABELS[p.blockType] ?? BLOCK_LABELS.lesson;
              return (
                <div
                  key={p.id}
                  onClick={() => toggleDone(p)}
                  className={`academy-card rounded-2xl p-4 flex items-start gap-3 cursor-pointer transition-all ${
                    p.isCompleted ? "opacity-65" : ""
                  }`}
                >
                  {p.isCompleted ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0 mt-0.5" />
                  ) : (
                    <Circle className="w-5 h-5 text-[var(--text-muted)] shrink-0 mt-0.5" />
                  )}
                  <div className="flex-1 min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${b.cls}`}>
                        {b.label}
                      </span>
                      <span className="text-[11px] text-[var(--text-muted)] inline-flex items-center gap-1 tabular-nums">
                        <Clock className="w-3 h-3" /> {toPersianDigits(p.durationMinutes)} دقیقه
                      </span>
                    </div>
                    <div className={`text-sm font-bold ${p.isCompleted ? "line-through" : ""}`}>
                      {p.titleFa}
                    </div>
                    <div className="text-xs text-[var(--text-muted)]">{p.notesFa}</div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : null}
    </div>
  );
}
