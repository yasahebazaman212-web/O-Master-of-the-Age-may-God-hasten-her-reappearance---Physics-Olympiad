"use client";

import React, { useEffect, useState, useMemo } from "react";
import Link from "next/link";
import { FileCode2, Search, Loader2 } from "lucide-react";
import { MathFormula } from "@/components/ui/MathText";
import { toPersianDigits } from "@/lib/utils";

interface FormulaTopic {
  slug: string;
  titleFa: string;
  domainTitle: string;
  hallidayRef: string;
  keyFormulasLatex: string[];
}

export default function FormulasPage() {
  const [items, setItems] = useState<FormulaTopic[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [domainFilter, setDomainFilter] = useState("all");

  useEffect(() => {
    fetch("/api/curriculum", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        const list: FormulaTopic[] = [];
        for (const dom of d.domains ?? []) {
          for (const t of dom.topics ?? []) {
            if (t.keyFormulasLatex?.length) {
              list.push({
                slug: t.slug,
                titleFa: t.titleFa,
                domainTitle: dom.titleFa,
                hallidayRef: t.hallidayRef,
                keyFormulasLatex: t.keyFormulasLatex,
              });
            }
          }
        }
        setItems(list);
      })
      .finally(() => setLoading(false));
  }, []);

  const domains = useMemo(() => Array.from(new Set(items.map((i) => i.domainTitle))), [items]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((item) => {
      if (domainFilter !== "all" && item.domainTitle !== domainFilter) return false;
      if (!q) return true;
      return `${item.titleFa} ${item.domainTitle} ${item.keyFormulasLatex.join(" ")}`.toLowerCase().includes(q);
    });
  }, [items, query, domainFilter]);

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <div>
        <Link href="/" className="text-xs text-blue-600 dark:text-cyan-400 hover:underline">
          ← بازگشت به خانه
        </Link>
        <h1 className="text-2xl sm:text-3xl font-extrabold mt-1 flex items-center gap-2">
          <FileCode2 className="w-7 h-7 text-blue-500" />
          فرمول‌نامه جامع فیزیک و ریاضیات (LaTeX)
        </h1>
        <p className="text-sm text-[var(--text-muted)] mt-1">
          مرجع سریع، دقیق و قابل جست‌وجوی روابط کلیدی فیزیک المپیاد و ریاضیات فیزیک.
        </p>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[var(--text-muted)] absolute right-3 top-3" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="جست‌وجوی نام مبحث یا فرمول..."
            className="w-full h-10 pr-9 pl-3 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-sm"
          />
        </div>
        <select
          value={domainFilter}
          onChange={(e) => setDomainFilter(e.target.value)}
          className="h-10 px-3 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-sm"
        >
          <option value="all">همه بخش‌ها ({toPersianDigits(items.length)})</option>
          {domains.map((d) => (
            <option key={d} value={d}>{d}</option>
          ))}
        </select>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20 gap-2 text-sm text-[var(--text-muted)]">
          <Loader2 className="w-5 h-5 animate-spin text-blue-500" /> در حال بارگذاری فرمول‌نامه...
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((topic) => (
            <div key={topic.slug} className="academy-card rounded-2xl p-5 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-500/10 text-blue-600 dark:text-cyan-300">
                    {topic.domainTitle}
                  </span>
                  <h2 className="font-bold text-base mt-1">{topic.titleFa}</h2>
                </div>
                <Link
                  href={`/questions?topic=${topic.slug}`}
                  className="text-[11px] font-semibold text-blue-600 dark:text-cyan-400 hover:underline shrink-0"
                >
                  تمرین ←
                </Link>
              </div>
              <div className="space-y-2">
                {topic.keyFormulasLatex.map((f, idx) => (
                  <MathFormula key={idx} latex={f} display className="py-2 text-sm" />
                ))}
              </div>
              <div className="text-[11px] text-[var(--text-muted)]">{topic.hallidayRef}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
