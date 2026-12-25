"use client";

import React from "react";
import { MathText } from "./MathText";

const SNIPPETS = [
  { label: "a/b", code: "$\\frac{a}{b}$" },
  { label: "√x", code: "$\\sqrt{x}$" },
  { label: "x²", code: "$x^2$" },
  { label: "v₀", code: "$v_0$" },
  { label: "∫", code: "$\\int_{a}^{b} f(x)\\,dx$" },
  { label: "∑", code: "$\\sum \\vec{F} = m\\vec{a}$" },
  { label: "θ", code: "$\\theta$" },
  { label: "π", code: "$\\pi$" },
  { label: "Δ", code: "$\\Delta$" },
  { label: "μ", code: "$\\mu$" },
  { label: "ω", code: "$\\omega$" },
  { label: "ε₀", code: "$\\varepsilon_0$" },
  { label: "⃗v", code: "$\\vec{v}$" },
  { label: "dx/dt", code: "$\\frac{dx}{dt}$" },
];

export function LatexToolbar({
  value,
  onInsert,
  showPreview = true,
}: {
  value: string;
  onInsert: (snippet: string) => void;
  showPreview?: boolean;
}) {
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="text-[11px] font-medium text-[var(--text-muted)] ml-1">درج فرمول LaTeX:</span>
        {SNIPPETS.map((s) => (
          <button
            key={s.label}
            type="button"
            onClick={() => onInsert(s.code)}
            className="px-2 py-1 text-xs font-mono-math rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] hover:border-blue-500 hover:text-blue-600 dark:hover:text-cyan-300 transition-colors cursor-pointer"
          >
            {s.label}
          </button>
        ))}
      </div>
      {showPreview && value.includes("$") && (
        <div className="rounded-lg border border-dashed border-[var(--border-subtle)] bg-[var(--bg-surface-muted)]/60 px-3 py-2 text-sm">
          <div className="text-[11px] text-[var(--text-muted)] mb-1">پیش‌نمایش فرمول:</div>
          <MathText text={value} />
        </div>
      )}
    </div>
  );
}
