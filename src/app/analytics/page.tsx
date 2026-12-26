"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { BarChart3, Loader2, TrendingUp, AlertTriangle, CheckCircle2 } from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import { useApp } from "@/components/layout/ThemeProvider";
import { toPersianDigits } from "@/lib/utils";

interface AnalyticsPayload {
  guest: boolean;
  summary: {
    questionsSolved: number;
    accuracyPercent: number;
    avgTimeSeconds: number;
    lessonsCompleted: number;
    totalLessons: number;
    totalTopics: number;
    bankSize: number;
  };
  topicMastery: { topicSlug: string; titleFa: string; mastery: number }[];
  weeklyTrend: { day: string; score: number; questions: number }[];
  strengths: { topicSlug: string; titleFa: string; mastery: number }[];
  weaknesses: { topicSlug: string; titleFa: string; mastery: number }[];
  remainingTopics?: number;
}

export default function AnalyticsPage() {
  const { user, setAuthModalOpen } = useApp();
  const [data, setData] = useState<AnalyticsPayload | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    fetch("/api/analytics", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => setData(d))
      .finally(() => setLoading(false));
  }, [user]);

  if (loading || !data) {
    return (
      <div className="flex items-center justify-center py-24 gap-2 text-sm text-[var(--text-muted)]">
        <Loader2 className="w-5 h-5 animate-spin text-indigo-500" /> در حال تحلیل داده‌های یادگیری...
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <div>
        <Link href="/" className="text-xs text-blue-600 dark:text-cyan-400 hover:underline">
          ← بازگشت به خانه
        </Link>
        <h1 className="text-2xl sm:text-3xl font-extrabold mt-1 flex items-center gap-2">
          <BarChart3 className="w-7 h-7 text-indigo-500" />
          داشبورد تحلیل عملکرد و کارنامه پیشرفت
        </h1>
        <p className="text-sm text-[var(--text-muted)] mt-1">
          پایش زنده درصد تسلط، روند روزانه و هفتگی، نقاط قوت و ضعف و تنظیم خودکار برنامه بعدی.
        </p>
      </div>

      {data.guest && (
        <div className="rounded-2xl bg-amber-500/10 border border-amber-500/30 p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
          <span>برای مشاهده آمار و نمودارهای واقعی پیشرفت شخصی (یا حساب آزمایشی سارا رضایی)، وارد شوید.</span>
          <button
            type="button"
            onClick={() => setAuthModalOpen(true)}
            className="px-4 py-2 rounded-xl bg-amber-500 text-slate-950 font-bold cursor-pointer"
          >
            ورود / حساب آزمایشی
          </button>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {[
          { label: "تعداد سؤالات حل‌شده", val: data.summary.questionsSolved, color: "text-blue-500" },
          { label: "درصد پاسخ‌های صحیح", val: `${data.summary.accuracyPercent}٪`, color: "text-emerald-500" },
          { label: "میانگین زمان پاسخ‌گویی", val: `${data.summary.avgTimeSeconds} ثانیه`, color: "text-amber-500" },
          { label: "درس‌های تکمیل‌شده", val: `${data.summary.lessonsCompleted}/${data.summary.totalLessons}`, color: "text-cyan-500" },
        ].map((kpi) => (
          <div key={kpi.label} className="academy-card rounded-2xl p-4 sm:p-5">
            <div className="text-xs text-[var(--text-muted)]">{kpi.label}</div>
            <div className={`text-2xl font-extrabold tabular-nums mt-2 ${kpi.color}`}>
              {toPersianDigits(kpi.val)}
            </div>
          </div>
        ))}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="academy-card rounded-3xl p-5 space-y-3">
          <h2 className="font-bold text-sm flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-cyan-500" /> روند پیشرفت هفتگی
          </h2>
          <div className="h-64 w-full" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data.weeklyTrend}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.18} />
                <XAxis dataKey="day" stroke="#94a3b8" fontSize={12} />
                <YAxis stroke="#94a3b8" fontSize={12} domain={[0, 100]} />
                <Tooltip />
                <Line type="monotone" dataKey="score" name="میانگین نمره" stroke="#06b6d4" strokeWidth={3} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="academy-card rounded-3xl p-5 space-y-3">
          <h2 className="font-bold text-sm">درصد تسلط بر مباحث مطالعه‌شده</h2>
          <div className="h-64 w-full" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.topicMastery.map((t) => ({ name: t.titleFa.slice(0, 16), mastery: t.mastery }))}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.18} />
                <XAxis dataKey="name" stroke="#94a3b8" fontSize={10} />
                <YAxis stroke="#94a3b8" fontSize={12} domain={[0, 100]} />
                <Tooltip />
                <Bar dataKey="mastery" name="تسلط ٪" fill="#3b82f6" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Strengths & Weaknesses */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="academy-card rounded-2xl p-5 space-y-3 border-emerald-500/25">
          <h3 className="font-bold text-sm text-emerald-600 dark:text-emerald-400 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4" /> نقاط قوت
          </h3>
          {data.strengths.length === 0 ? (
            <div className="text-xs text-[var(--text-muted)]">با حل تمرین‌های بیشتر، نقاط قوت شما شناسایی می‌شوند.</div>
          ) : (
            data.strengths.map((s) => (
              <div key={s.topicSlug} className="flex justify-between items-center p-2.5 rounded-xl bg-emerald-500/10 text-xs">
                <span className="font-semibold">{s.titleFa}</span>
                <span className="font-bold tabular-nums">{toPersianDigits(s.mastery)}٪</span>
              </div>
            ))
          )}
        </div>

        <div className="academy-card rounded-2xl p-5 space-y-3 border-rose-500/25">
          <h3 className="font-bold text-sm text-rose-600 dark:text-rose-400 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4" /> مباحث نیازمند تمرکز ویژه
          </h3>
          {data.weaknesses.length === 0 ? (
            <div className="text-xs text-[var(--text-muted)]">ضعف بحرانی ثبت نشده است.</div>
          ) : (
            data.weaknesses.map((w) => (
              <div key={w.topicSlug} className="flex justify-between items-center p-2.5 rounded-xl bg-rose-500/10 text-xs">
                <span className="font-semibold">{w.titleFa}</span>
                <Link href={`/questions?topic=${w.topicSlug}`} className="font-bold text-blue-600 dark:text-cyan-400 hover:underline">
                  تمرین ({toPersianDigits(w.mastery)}٪) ←
                </Link>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
