import type { ReactNode } from "react";

export function generateStaticParams() {
  return [{ slug: "lesson-1" }, { slug: "lesson-2" }];
}

export default function LessonLayout({ children }: { children: ReactNode }) {
  return children;
}
