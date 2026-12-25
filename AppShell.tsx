"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Search,
  Bell,
  Sun,
  Moon,
  Menu,
  X,
  Home,
  BookOpen,
  PenTool,
  Timer,
  User,
  ChevronRight,
  ChevronLeft,
  Bot,
  Sparkles,
  LogOut,
  CheckCircle2,
  AlertCircle,
  Loader2,
  FlaskConical,
  BarChart3,
  Sigma,
  Database,
  CalendarCheck,
  Library,
  Calculator,
  CheckSquare,
  Award,
  Trophy,
  FolderKanban,
  FileCode2,
  Settings,
} from "lucide-react";
import { useApp } from "./ThemeProvider";
import { ACADEMY_SECTIONS } from "@/lib/utils";
import { IconByName } from "../ui/IconByName";

const SIDEBAR_GROUPS = [
  {
    title: "مسیر یادگیری",
    items: [
      { label: "خانه و داشبورد", href: "/", icon: Home },
      { label: "آموزش فیزیک", href: "/learn", icon: BookOpen },
      { label: "آموزش هالیدی", href: "/halliday", icon: Library },
      { label: "آکادمی ریاضیات", href: "/math", icon: Sigma },
      { label: "فرمول‌نامه فیزیک", href: "/formulas", icon: FileCode2 },
    ],
  },
  {
    title: "هوش مصنوعی و تمرین",
    items: [
      { label: "معلم خصوصی AI", href: "/tutor", icon: Bot },
      { label: "بانک سؤال نامحدود", href: "/questions", icon: Database },
      { label: "حل مسئله و تمرین", href: "/practice", icon: PenTool },
      { label: "تصحیح هوشمند", href: "/grader", icon: CheckSquare },
    ],
  },
  {
    title: "آزمون و المپیاد",
    items: [
      { label: "آزمون‌های آزمایشی", href: "/exams", icon: Timer },
      { label: "المپیاد مرحله اول", href: "/olympiad/stage1", icon: Award },
      { label: "المپیاد مرحله دوم", href: "/olympiad/stage2", icon: Trophy },
    ],
  },
  {
    title: "ابزارها و مدیریت",
    items: [
      { label: "آزمایشگاه مجازی", href: "/lab", icon: FlaskConical },
      { label: "ماشین‌حساب علمی", href: "/tools", icon: Calculator },
      { label: "برنامه‌ریز هوشمند", href: "/planner", icon: CalendarCheck },
      { label: "گزارش پیشرفت", href: "/analytics", icon: BarChart3 },
      { label: "کتابخانه و RAG", href: "/library", icon: FolderKanban },
      { label: "تنظیمات و پروفایل", href: "/profile", icon: Settings },
    ],
  },
];

interface SearchResults {
  topics: { id: number; slug: string; titleFa: string; descriptionFa: string }[];
  lessons: { id: number; slug: string; titleFa: string; difficulty: number }[];
  questions: { id: number; stemFa: string; difficulty: number }[];
  sources: { id: number; titleFa: string; chapterRef: string | null }[];
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const {
    theme,
    toggleTheme,
    user,
    setUser,
    aiStatus,
    authModalOpen,
    setAuthModalOpen,
  } = useApp();

  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);

  // Smart Search
  const [searchQuery, setSearchQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchResults, setSearchResults] = useState<SearchResults>({
    topics: [],
    lessons: [],
    questions: [],
    sources: [],
  });
  const searchRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMobileDrawerOpen(false);
    setSearchOpen(false);
    setNotifOpen(false);
    setProfileMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setSearchOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    if (!searchQuery.trim()) {
      setSearchResults({ topics: [], lessons: [], questions: [], sources: [] });
      return;
    }
    const timer = setTimeout(async () => {
      setSearchLoading(true);
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(searchQuery.trim())}`);
        if (res.ok) {
          const data = await res.json();
          setSearchResults(data);
        }
      } catch {
        // ignore
      } finally {
        setSearchLoading(false);
      }
    }, 240);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    setProfileMenuOpen(false);
    router.refresh();
  }

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      {/* Top Sticky Header */}
      <header className="sticky top-0 z-40 h-16 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/92 backdrop-blur-md px-3 sm:px-5 flex items-center justify-between gap-2 sm:gap-4">
        {/* Brand + Mobile Menu */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setMobileDrawerOpen(true)}
            className="lg:hidden p-2 rounded-xl border border-[var(--border-subtle)] hover:bg-[var(--bg-surface-muted)] cursor-pointer"
            aria-label="باز کردن منوی آکادمی"
          >
            <Menu className="w-5 h-5" />
          </button>

          <Link href="/" className="flex items-center gap-2.5 group">
            <img
              src="/images/logo-emblem.png"
              alt="Physics Olympiad AI"
              className="w-9 h-9 rounded-xl object-cover ring-1 ring-blue-500/30 shadow-sm"
            />
            <div className="hidden sm:block leading-tight">
              <div className="font-bold text-sm tracking-tight text-[var(--text-primary)] group-hover:text-blue-600 dark:group-hover:text-cyan-400 transition-colors">
                Physics Olympiad AI
              </div>
              <div className="text-[11px] text-[var(--text-muted)]">
                آکادمی هوشمند المپیاد فیزیک
              </div>
            </div>
          </Link>
        </div>

        {/* Smart Search Bar */}
        <div ref={searchRef} className="relative flex-1 max-w-md mx-1">
          <div className="relative flex items-center">
            <Search className="w-4 h-4 text-[var(--text-muted)] absolute right-3 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onFocus={() => setSearchOpen(true)}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setSearchOpen(true);
              }}
              placeholder="جست‌وجوی مبحث، درس، فرمول، سؤال..."
              className="w-full h-10 pr-9 pl-3 rounded-xl text-sm bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 placeholder:text-[var(--text-muted)] transition-all"
            />
          </div>

          {searchOpen && searchQuery.trim().length > 0 && (
            <div className="absolute top-12 right-0 left-0 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-xl p-3 max-h-96 overflow-y-auto z-50 space-y-3">
              {searchLoading ? (
                <div className="flex items-center gap-2 text-xs text-[var(--text-muted)] p-2">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  در حال جست‌وجو در پایگاه دانش...
                </div>
              ) : (
                <>
                  {searchResults.topics.length > 0 && (
                    <div>
                      <div className="text-[11px] font-semibold text-[var(--text-muted)] px-2 mb-1">سرفصل‌ها</div>
                      {searchResults.topics.map((t) => (
                        <Link
                          key={t.id}
                          href={`/learn?topic=${t.slug}`}
                          className="block px-2 py-2 rounded-lg hover:bg-[var(--bg-surface-muted)] text-sm font-medium"
                        >
                          {t.titleFa}
                        </Link>
                      ))}
                    </div>
                  )}
                  {searchResults.lessons.length > 0 && (
                    <div>
                      <div className="text-[11px] font-semibold text-[var(--text-muted)] px-2 mb-1">درس‌های ساختارمند</div>
                      {searchResults.lessons.map((l) => (
                        <Link
                          key={l.id}
                          href={`/lessons/${l.slug}`}
                          className="block px-2 py-2 rounded-lg hover:bg-[var(--bg-surface-muted)] text-sm"
                        >
                          {l.titleFa}
                        </Link>
                      ))}
                    </div>
                  )}
                  {searchResults.questions.length > 0 && (
                    <div>
                      <div className="text-[11px] font-semibold text-[var(--text-muted)] px-2 mb-1">سؤالات بانک هوشمند</div>
                      {searchResults.questions.map((q) => (
                        <Link
                          key={q.id}
                          href="/questions"
                          className="block px-2 py-2 rounded-lg hover:bg-[var(--bg-surface-muted)] text-xs line-clamp-2 text-[var(--text-secondary)]"
                        >
                          {q.stemFa.replace(/\$/g, "")}
                        </Link>
                      ))}
                    </div>
                  )}
                  {searchResults.topics.length === 0 &&
                    searchResults.lessons.length === 0 &&
                    searchResults.questions.length === 0 &&
                    searchResults.sources.length === 0 && (
                      <div className="text-xs text-[var(--text-muted)] p-3 text-center">
                        نتیجه‌ای یافت نشد. از <Link href="/tutor" className="text-blue-500 underline">معلم هوش مصنوعی</Link> بپرسید.
                      </div>
                    )}
                </>
              )}
            </div>
          )}
        </div>

        {/* Right Actions (Left side visually in RTL) */}
        <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
          {/* Transparent AI Engine Status Pill */}
          <Link
            href="/library"
            title={aiStatus?.noticeFa || "وضعیت موتور هوش مصنوعی"}
            className={`hidden md:flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium border whitespace-nowrap ${
              aiStatus?.connected
                ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/30"
                : "bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/30"
            }`}
          >
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                aiStatus?.connected ? "bg-emerald-500" : "bg-amber-500"
              }`}
            />
            {aiStatus?.connected ? "API زنده متصل" : "موتور علمی داخلی"}
          </Link>

          {/* Theme Toggle */}
          <button
            type="button"
            onClick={toggleTheme}
            className="p-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] hover:border-blue-500 transition-colors cursor-pointer"
            aria-label="تغییر تم تاریک و روشن"
          >
            {theme === "dark" ? (
              <Sun className="w-4 h-4 text-amber-400" />
            ) : (
              <Moon className="w-4 h-4 text-slate-700" />
            )}
          </button>

          {/* Notifications */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setNotifOpen((p) => !p);
                setProfileMenuOpen(false);
              }}
              className="p-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] hover:border-blue-500 transition-colors cursor-pointer relative"
              aria-label="اعلان‌ها"
            >
              <Bell className="w-4 h-4" />
              <span className="w-2 h-2 rounded-full bg-amber-500 absolute top-1.5 left-1.5" />
            </button>

            {notifOpen && (
              <div className="absolute left-0 top-12 w-72 sm:w-80 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-xl p-3 z-50 space-y-2">
                <div className="flex items-center justify-between px-1">
                  <span className="font-bold text-sm">اعلان‌های هوشمند</span>
                  <span className="text-[11px] text-amber-600 dark:text-amber-400">یادآوری مطالعاتی</span>
                </div>
                <Link
                  href="/planner"
                  className="block p-2.5 rounded-xl bg-[var(--bg-surface-muted)] hover:border-blue-500/50 border border-transparent text-xs space-y-1"
                >
                  <div className="font-semibold text-[var(--text-primary)]">برنامه روزانه آماده است</div>
                  <div className="text-[var(--text-muted)]">امروز تمرکز ویژه روی رفع ضعف سطح شیب‌دار و آزمون روزانه است.</div>
                </Link>
                <Link
                  href="/library"
                  className="block p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs space-y-1"
                >
                  <div className="font-semibold text-amber-700 dark:text-amber-300">وضعیت اتصال PHYSICS AI</div>
                  <div className="text-[var(--text-secondary)]">
                    {aiStatus?.connected
                      ? "سرویس API خارجی متصل و فعال است."
                      : "در حال استفاده از موتور داخلی RAG و پارامتریک (شفاف و بدون هزینه)."}
                  </div>
                </Link>
              </div>
            )}
          </div>

          {/* Profile / Login */}
          <div className="relative">
            {user ? (
              <button
                type="button"
                onClick={() => {
                  setProfileMenuOpen((p) => !p);
                  setNotifOpen(false);
                }}
                className="flex items-center gap-2 pl-2.5 pr-1 py-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] hover:border-blue-500 transition-colors cursor-pointer"
              >
                <span className="w-7 h-7 rounded-lg bg-gradient-to-br from-blue-600 to-cyan-500 text-white text-xs font-bold flex items-center justify-center">
                  {user.avatarInitials}
                </span>
                <span className="hidden md:inline text-xs font-semibold max-w-[90px] truncate">
                  {user.name}
                </span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setAuthModalOpen(true)}
                className="px-3 py-2 rounded-xl bg-gradient-to-l from-blue-600 to-cyan-600 hover:from-blue-500 hover:to-cyan-500 text-white text-xs font-semibold shadow-sm cursor-pointer whitespace-nowrap"
              >
                ورود / ثبت‌نام
              </button>
            )}

            {profileMenuOpen && user && (
              <div className="absolute left-0 top-12 w-56 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-xl p-2 z-50 space-y-1">
                <div className="px-3 py-2 border-b border-[var(--border-subtle)]">
                  <div className="text-sm font-bold">{user.name}</div>
                  <div className="text-[11px] text-[var(--text-muted)] truncate">{user.email}</div>
                </div>
                <Link href="/profile" className="flex items-center gap-2 px-3 py-2 rounded-xl hover:bg-[var(--bg-surface-muted)] text-xs font-medium">
                  <User className="w-4 h-4" /> پروفایل و تنظیمات
                </Link>
                <Link href="/analytics" className="flex items-center gap-2 px-3 py-2 rounded-xl hover:bg-[var(--bg-surface-muted)] text-xs font-medium">
                  <BarChart3 className="w-4 h-4" /> کارنامه و تحلیل عملکرد
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="w-full flex items-center gap-2 px-3 py-2 rounded-xl hover:bg-rose-500/10 text-rose-600 dark:text-rose-400 text-xs font-medium cursor-pointer"
                >
                  <LogOut className="w-4 h-4" /> خروج از حساب
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Main Body with Collapsible Desktop Sidebar */}
      <div className="flex flex-1 min-w-0">
        {/* Desktop RTL Right Sidebar */}
        <aside
          className={`hidden lg:flex flex-col shrink-0 border-l border-[var(--border-subtle)] bg-[var(--bg-surface)] transition-all duration-200 sticky top-16 h-[calc(100vh-4rem)] ${
            sidebarCollapsed ? "w-[74px]" : "w-64"
          }`}
        >
          <div className="flex items-center justify-between px-3 py-2.5 border-b border-[var(--border-subtle)]">
            {!sidebarCollapsed && (
              <span className="text-xs font-bold text-[var(--text-muted)]">منوی آکادمی</span>
            )}
            <button
              type="button"
              onClick={() => setSidebarCollapsed((c) => !c)}
              className="p-1.5 rounded-lg hover:bg-[var(--bg-surface-muted)] text-[var(--text-muted)] mx-auto cursor-pointer"
              aria-label="جمع یا باز کردن منوی کناری"
            >
              {sidebarCollapsed ? <ChevronLeft className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
            </button>
          </div>

          <nav className="flex-1 overflow-y-auto px-2 py-3 space-y-5">
            {SIDEBAR_GROUPS.map((group) => (
              <div key={group.title} className="space-y-1">
                {!sidebarCollapsed && (
                  <div className="px-3 text-[10px] font-bold text-[var(--text-muted)] tracking-wide">
                    {group.title}
                  </div>
                )}
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const active =
                    item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      title={sidebarCollapsed ? item.label : undefined}
                      className={`flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-medium transition-all ${
                        active
                          ? "bg-gradient-to-l from-blue-600/15 to-cyan-500/10 text-blue-700 dark:text-cyan-300 border border-blue-500/25 font-semibold"
                          : "text-[var(--text-secondary)] hover:bg-[var(--bg-surface-muted)] hover:text-[var(--text-primary)]"
                      } ${sidebarCollapsed ? "justify-center px-0" : ""}`}
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      {!sidebarCollapsed && <span className="truncate">{item.label}</span>}
                    </Link>
                  );
                })}
              </div>
            ))}
          </nav>
        </aside>

        {/* Main Content Viewport */}
        <main className="flex-1 min-w-0 px-3 sm:px-6 lg:px-8 py-5 sm:py-6 pb-safe-nav lg:pb-10">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation Bar */}
      <nav className="lg:hidden fixed bottom-0 right-0 left-0 z-40 h-16 border-t border-[var(--border-subtle)] bg-[var(--bg-surface)]/95 backdrop-blur-md px-1 flex items-center justify-around">
        {[
          { label: "خانه", href: "/", icon: Home },
          { label: "آموزش", href: "/learn", icon: BookOpen },
          { label: "تمرین", href: "/practice", icon: PenTool },
          { label: "آزمون", href: "/exams", icon: Timer },
          { label: "پروفایل", href: "/profile", icon: User },
        ].map((item) => {
          const Icon = item.icon;
          const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center justify-center gap-0.5 flex-1 h-full text-[11px] font-medium transition-colors ${
                active ? "text-blue-600 dark:text-cyan-400 font-bold" : "text-[var(--text-muted)]"
              }`}
            >
              <Icon className="w-5 h-5" />
              <span>{item.label}</span>
            </Link>
          );
        })}
        <button
          type="button"
          onClick={() => setMobileDrawerOpen(true)}
          className="flex flex-col items-center justify-center gap-0.5 flex-1 h-full text-[11px] font-medium text-[var(--text-muted)] cursor-pointer"
        >
          <Sparkles className="w-5 h-5" />
          <span>بیشتر</span>
        </button>
      </nav>

      {/* Mobile Slide-Over Drawer with all 20 Academy Sections */}
      {mobileDrawerOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-black/55 backdrop-blur-xs"
            onClick={() => setMobileDrawerOpen(false)}
          />
          <div className="relative z-10 w-[85vw] max-w-xs h-full bg-[var(--bg-surface)] border-l border-[var(--border-subtle)] flex flex-col shadow-2xl">
            <div className="h-16 px-4 flex items-center justify-between border-b border-[var(--border-subtle)]">
              <div className="font-bold text-sm">تمام بخش‌های آکادمی (۲۰ بخش)</div>
              <button
                type="button"
                onClick={() => setMobileDrawerOpen(false)}
                className="p-2 rounded-lg hover:bg-[var(--bg-surface-muted)] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-3 space-y-1.5">
              {ACADEMY_SECTIONS.map((s) => (
                <Link
                  key={s.id}
                  href={s.href}
                  className="flex items-center gap-3 p-2.5 rounded-xl hover:bg-[var(--bg-surface-muted)] transition-colors"
                >
                  <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${s.accent}`}>
                    <IconByName name={s.icon} className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-semibold truncate">{s.title}</div>
                    <div className="text-[10px] text-[var(--text-muted)] truncate">{s.description}</div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Global Auth Modal */}
      {authModalOpen && <AuthModal onClose={() => setAuthModalOpen(false)} />}
    </div>
  );
}

function AuthModal({ onClose }: { onClose: () => void }) {
  const { setUser } = useApp();
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [grade, setGrade] = useState<"10" | "11" | "12">("11");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSuccess("");
    setLoading(true);
    try {
      const endpoint = mode === "login" ? "/api/auth/login" : "/api/auth/register";
      const body = mode === "login" ? { email, password } : { name, email, password, grade };
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "خطا در احراز هویت");
        return;
      }
      setUser(data.user);
      setSuccess("ورود با موفقیت انجام شد!");
      setTimeout(() => {
        onClose();
        router.refresh();
      }, 400);
    } catch {
      setError("خطا در ارتباط با سرور");
    } finally {
      setLoading(false);
    }
  }

  async function handleDemoLogin() {
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: "sara.rezaei@physicsai.ir",
          password: "Physics1404!",
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setUser(data.user);
        onClose();
        router.refresh();
      } else {
        setError(data.error || "خطا در ورود حساب آزمایشی");
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-black/60 backdrop-blur-xs" onClick={onClose} />
      <div className="relative z-10 w-full max-w-md rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-2xl space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-bold text-lg">
              {mode === "login" ? "ورود به آکادمی هوشمند" : "ساخت حساب دانش‌آموز"}
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              برای ذخیره دائمی پیشرفت، کارنامه، برنامه و تاریخچه معلم هوش مصنوعی
            </p>
          </div>
          <button type="button" onClick={onClose} className="p-1.5 rounded-lg hover:bg-[var(--bg-surface-muted)] cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex rounded-xl p-1 bg-[var(--bg-surface-muted)]">
          <button
            type="button"
            onClick={() => setMode("login")}
            className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all cursor-pointer ${
              mode === "login" ? "bg-[var(--bg-surface)] shadow-sm text-blue-600 dark:text-cyan-400" : "text-[var(--text-muted)]"
            }`}
          >
            ورود
          </button>
          <button
            type="button"
            onClick={() => setMode("register")}
            className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all cursor-pointer ${
              mode === "register" ? "bg-[var(--bg-surface)] shadow-sm text-blue-600 dark:text-cyan-400" : "text-[var(--text-muted)]"
            }`}
          >
            ثبت‌نام جدید
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          {mode === "register" && (
            <>
              <div>
                <label className="text-xs font-medium block mb-1">نام و نام خانوادگی</label>
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] text-sm focus:outline-none focus:border-blue-500"
                  placeholder="مثلاً: علی محمدی"
                />
              </div>
              <div>
                <label className="text-xs font-medium block mb-1">پایه تحصیلی</label>
                <select
                  value={grade}
                  onChange={(e) => setGrade(e.target.value as "10" | "11" | "12")}
                  className="w-full h-10 px-3 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] text-sm focus:outline-none focus:border-blue-500"
                >
                  <option value="10">پایه دهم</option>
                  <option value="11">پایه یازدهم (پیشنهادی المپیاد)</option>
                  <option value="12">پایه دوازدهم</option>
                </select>
              </div>
            </>
          )}
          <div>
            <label className="text-xs font-medium block mb-1">ایمیل</label>
            <input
              required
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              dir="ltr"
              className="w-full h-10 px-3 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] text-sm text-left focus:outline-none focus:border-blue-500"
              placeholder="name@example.com"
            />
          </div>
          <div>
            <label className="text-xs font-medium block mb-1">رمز عبور</label>
            <input
              required
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              dir="ltr"
              className="w-full h-10 px-3 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] text-sm text-left focus:outline-none focus:border-blue-500"
              placeholder="••••••"
            />
          </div>

          {error && (
            <div className="flex items-center gap-2 text-xs text-rose-600 dark:text-rose-400 bg-rose-500/10 p-2.5 rounded-xl">
              <AlertCircle className="w-4 h-4 shrink-0" /> {error}
            </div>
          )}
          {success && (
            <div className="flex items-center gap-2 text-xs text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 p-2.5 rounded-xl">
              <CheckCircle2 className="w-4 h-4 shrink-0" /> {success}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full h-11 rounded-xl bg-gradient-to-l from-blue-600 to-cyan-600 hover:from-blue-500 hover:to-cyan-500 text-white font-bold text-sm transition-all cursor-pointer disabled:opacity-60"
          >
            {loading ? "در حال پردازش..." : mode === "login" ? "ورود به حساب" : "ایجاد حساب"}
          </button>
        </form>

        <div className="pt-3 border-t border-[var(--border-subtle)] space-y-2">
          <div className="text-[11px] text-[var(--text-muted)] text-center">
            یا با حساب آزمایشی دانش‌آموز پایه یازدهم (دارای سابقه و کارنامه) وارد شوید:
          </div>
          <button
            type="button"
            onClick={handleDemoLogin}
            disabled={loading}
            className="w-full h-10 rounded-xl border border-amber-500/40 bg-amber-500/10 hover:bg-amber-500/20 text-amber-700 dark:text-amber-300 text-xs font-bold transition-colors cursor-pointer"
          >
            ورود سریع با حساب آزمایشی (سارا رضایی)
          </button>
        </div>
      </div>
    </div>
  );
}
