"use client";

import {
  BookOpen,
  Orbit,
  Zap,
  Waves,
  Sigma,
  Library,
  Database,
  PenTool,
  Bot,
  CheckSquare,
  Timer,
  Award,
  Trophy,
  FlaskConical,
  Calculator,
  FileCode2,
  CalendarCheck,
  BarChart3,
  FolderKanban,
  Settings,
  Compass,
} from "lucide-react";

const MAP = {
  BookOpen,
  Orbit,
  Zap,
  Waves,
  Sigma,
  Library,
  Database,
  PenTool,
  Bot,
  CheckSquare,
  Timer,
  Award,
  Trophy,
  FlaskConical,
  Calculator,
  FileCode2,
  CalendarCheck,
  BarChart3,
  FolderKanban,
  Settings,
} as const;

export function IconByName({ name, className = "w-5 h-5" }: { name: string; className?: string }) {
  const Icon = (MAP as Record<string, typeof BookOpen>)[name] ?? Compass;
  return <Icon className={className} />;
}
