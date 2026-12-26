"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { Settings, Sun, Moon, CheckCircle2, LogOut, ShieldCheck, AlertTriangle } from "lucide-react";
import { useApp } from "@/components/layout/ThemeProvider";

export default function ProfilePage() {
  const { user, setUser, theme, toggleTheme, aiStatus, setAuthModalOpen } = useApp();

  const [name, setName] = useState("");
  const [grade, setGrade] = useState<"10" | "11" | "12">("11");
  const [target, setTarget] = useState<"stage1" | "stage2" | "international">("stage1");
  const [freeMinutes, setFreeMinutes] = useState(120);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState("");

  useEffect(() => {
    if (user) {
      setName(user.name);
      setGrade((user.grade as "10" | "11" | "12") || "11");
      setTarget((user.targetOlympiad as "stage1" | "stage2" | "international") || "stage1");
      setFreeMinutes(user.dailyFreeMinutes || 120);
    }
  }, [user]);

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMsg("");
    try {
      const res = await fetch("/api/auth/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          grade,
          targetOlympiad: target,
          dailyFreeMinutes: freeMinutes,
        }),
      });
      if (res.ok) {
        const d = await res.json();
        setUser(d.user);
        setMsg("تنظیمات پروفایل با موفقیت ذخیره شد.");
      }
    } finally {
      setSaving(false);
    }
  }

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <Link href="/" className="text-xs text-blue-600 dark:text-cyan-400 hover:underline">
          ← بازگشت به خانه
        </Link>
        <h1 className="text-2xl sm:text-3xl font-extrabold mt-1 flex items-center gap-2">
          <Settings className="w-7 h-7 text-slate-400" />
          تنظیمات و پروفایل دانش‌آموز
        </h1>
      </div>

      {/* Account Card */}
      {user ? (
        <form onSubmit={saveProfile} className="academy-card rounded-3xl p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-4">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-blue-600 to-cyan-500 text-white font-bold text-lg flex items-center justify-center">
                {user.avatarInitials}
              </div>
              <div>
                <div className="font-bold text-base">{user.name}</div>
                <div className="text-xs text-[var(--text-muted)]">{user.email}</div>
              </div>
            </div>
            <button
              type="button"
              onClick={logout}
              className="px-3.5 py-2 rounded-xl border border-rose-500/30 text-rose-500 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <LogOut className="w-4 h-4" /> خروج
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-bold block mb-1">نام و نام خانوادگی</label>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full h-10 px-3 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] text-sm"
              />
            </div>
            <div>
              <label className="text-xs font-bold block mb-1">پایه تحصیلی</label>
              <select
                value={grade}
                onChange={(e) => setGrade(e.target.value as "10" | "11" | "12")}
                className="w-full h-10 px-3 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] text-sm"
              >
                <option value="10">پایه دهم</option>
                <option value="11">پایه یازدهم</option>
                <option value="12">پایه دوازدهم</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-bold block mb-1">هدف المپیادی</label>
              <select
                value={target}
                onChange={(e) => setTarget(e.target.value as "stage1" | "stage2" | "international")}
                className="w-full h-10 px-3 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] text-sm"
              >
                <option value="stage1">قبولی در مرحله اول</option>
                <option value="stage2">مدال مرحله دوم کشوری</option>
                <option value="international">آمادگی تیم جهانی (IPhO)</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-bold block mb-1">زمان آزاد روزانه (دقیقه)</label>
              <input
                type="number"
                min={30}
                max={480}
                value={freeMinutes}
                onChange={(e) => setFreeMinutes(Number(e.target.value))}
                className="w-full h-10 px-3 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] text-sm"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold cursor-pointer"
            >
              ذخیره تنظیمات
            </button>
            {msg && (
              <span className="text-xs text-emerald-500 inline-flex items-center gap-1">
                <CheckCircle2 className="w-4 h-4" /> {msg}
              </span>
            )}
          </div>
        </form>
      ) : (
        <div className="academy-card rounded-3xl p-8 text-center space-y-4">
          <h2 className="font-bold text-lg">وارد حساب کاربری خود نشده‌اید</h2>
          <p className="text-xs text-[var(--text-muted)] max-w-md mx-auto leading-6">
            برای ذخیره خودکار پیشرفت درس‌ها، کارنامه آزمون‌ها، برنامه روزانه و تاریخچه گفت‌وگو با معلم هوش مصنوعی، وارد حساب شوید یا با یک کلیک از حساب آزمایشی سارا رضایی استفاده کنید.
          </p>
          <button
            type="button"
            onClick={() => setAuthModalOpen(true)}
            className="px-6 py-2.5 rounded-xl bg-gradient-to-l from-blue-600 to-cyan-600 text-white text-sm font-bold cursor-pointer"
          >
            ورود / ثبت‌نام / حساب آزمایشی
          </button>
        </div>
      )}

      {/* Theme & AI Status Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="academy-card rounded-2xl p-5 flex items-center justify-between">
          <div>
            <div className="font-bold text-sm">ظاهر رابط کاربری</div>
            <div className="text-xs text-[var(--text-muted)] mt-0.5">
              حالت فعلی: {theme === "dark" ? "تاریک (سرمه‌ای علمی)" : "روشن (سفید و آبی)"}
            </div>
          </div>
          <button
            type="button"
            onClick={toggleTheme}
            className="px-4 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            {theme === "dark" ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
            تغییر تم
          </button>
        </div>

        <div className="academy-card rounded-2xl p-5 space-y-1.5">
          <div className="font-bold text-sm flex items-center gap-2">
            {aiStatus?.connected ? (
              <ShieldCheck className="w-4 h-4 text-emerald-500" />
            ) : (
              <AlertTriangle className="w-4 h-4 text-amber-500" />
            )}
            وضعیت سرویس هوش مصنوعی
          </div>
          <div className="text-xs text-[var(--text-muted)]">{aiStatus?.provider}</div>
          <Link href="/library" className="text-xs font-semibold text-blue-500 hover:underline inline-block">
            مدیریت پایگاه دانش RAG ←
          </Link>
        </div>
      </div>
    </div>
  );
}
