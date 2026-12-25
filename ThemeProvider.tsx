"use client";

import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
import type { PublicUser } from "@/lib/auth";
import type { AiEngineStatus } from "@/lib/ai-engine";

interface AppContextValue {
  theme: "light" | "dark";
  toggleTheme: () => void;
  user: PublicUser | null;
  authLoading: boolean;
  refreshUser: () => Promise<void>;
  setUser: (u: PublicUser | null) => void;
  aiStatus: AiEngineStatus | null;
  authModalOpen: boolean;
  setAuthModalOpen: (open: boolean) => void;
}

const AppContext = createContext<AppContextValue>({
  theme: "dark",
  toggleTheme: () => {},
  user: null,
  authLoading: true,
  refreshUser: async () => {},
  setUser: () => {},
  aiStatus: null,
  authModalOpen: false,
  setAuthModalOpen: () => {},
});

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState<"light" | "dark">("dark");
  const [user, setUser] = useState<PublicUser | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [aiStatus, setAiStatus] = useState<AiEngineStatus | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);

  useEffect(() => {
    const saved = typeof window !== "undefined" ? localStorage.getItem("poai-theme") : null;
    const initial = saved === "light" || saved === "dark" ? saved : "dark";
    setTheme(initial);
    document.documentElement.classList.toggle("dark", initial === "dark");
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next = prev === "dark" ? "light" : "dark";
      localStorage.setItem("poai-theme", next);
      document.documentElement.classList.toggle("dark", next === "dark");
      return next;
    });
  }, []);

  const refreshUser = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/me", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setUser(data.user ?? null);
      }
    } catch {
      // ignore offline transient error
    } finally {
      setAuthLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
    fetch("/api/ai/status", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => setAiStatus(d))
      .catch(() => {});
  }, [refreshUser]);

  return (
    <AppContext.Provider
      value={{
        theme,
        toggleTheme,
        user,
        authLoading,
        refreshUser,
        setUser,
        aiStatus,
        authModalOpen,
        setAuthModalOpen,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  return useContext(AppContext);
}
