import type { ReactNode } from "react";

export function generateStaticParams() {
  return [{ domain: "mechanics" }, { domain: "electricity" }];
}

export default function LearnDomainLayout({ children }: { children: ReactNode }) {
  return children;
}
