"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import { evaluate, unit } from "mathjs";
import { Calculator } from "lucide-react";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import { toPersianDigits } from "@/lib/utils";

const TABS = [
  { id: "calc", label: "ماشین‌حساب علمی" },
  { id: "solver", label: "حل‌کننده معادلات" },
  { id: "units", label: "تبدیل یکاها" },
  { id: "vectors", label: "محاسبات برداری" },
  { id: "plot", label: "رسم نمودار" },
  { id: "motion", label: "تحلیل نمودار حرکت" },
  { id: "error", label: "خطا و عدم قطعیت" },
  { id: "physics", label: "ابزار محاسباتی فیزیک" },
] as const;

type TabId = (typeof TABS)[number]["id"];

export default function ScientificToolsPage() {
  const [tab, setTab] = useState<TabId>("calc");

  // Calculator
  const [expr, setExpr] = useState("sqrt(2 * 9.8 * 20)");
  const [calcOut, setCalcOut] = useState("19.79898987");

  // Equation solver (ax^2 + bx + c = 0)
  const [qa, setQa] = useState(1);
  const [qb, setQb] = useState(-5);
  const [qc, setQc] = useState(6);

  // Unit converter
  const [uVal, setUVal] = useState("72");
  const [uFrom, setUFrom] = useState("km/h");
  const [uTo, setUTo] = useState("m/s");
  const [uRes, setURes] = useState("20 m/s");

  // Vectors 3D
  const [ax, setAx] = useState(3);
  const [ay, setAy] = useState(4);
  const [az, setAz] = useState(0);
  const [bx, setBx] = useState(1);
  const [by, setBy] = useState(2);
  const [bz, setBz] = useState(3);

  // Function plot
  const [fnExpr, setFnExpr] = useState("sin(x) * exp(-0.15 * abs(x))");

  // Motion graph
  const [mv0, setMv0] = useState(6);
  const [ma, setMa] = useState(2);

  // Uncertainty
  const [eaVal, setEaVal] = useState(10);
  const [eaErr, setEaErr] = useState(0.2);
  const [ebVal, setEbVal] = useState(5);
  const [ebErr, setEbErr] = useState(0.1);

  // Quick physics solver
  const [pLen, setPLen] = useState(1.0);
  const [pGrav, setPGrav] = useState(9.81);

  function evalCalc() {
    try {
      const res = evaluate(expr);
      setCalcOut(String(res));
    } catch {
      setCalcOut("خطای نحو عبارت ریاضی");
    }
  }

  function convertUnit() {
    try {
      const res = unit(Number(uVal), uFrom).to(uTo);
      setURes(res.format({ precision: 6 }));
    } catch {
      setURes("یکاهای انتخابی با یکدیگر هم‌بعد نیستند!");
    }
  }

  const quadRoots = useMemo(() => {
    if (qa === 0) {
      return qb === 0 ? "بدون جواب یا بی‌نهایت جواب" : `معادله خطی: x = ${(-qc / qb).toFixed(4)}`;
    }
    const delta = qb * qb - 4 * qa * qc;
    if (delta > 0) {
      const x1 = (-qb + Math.sqrt(delta)) / (2 * qa);
      const x2 = (-qb - Math.sqrt(delta)) / (2 * qa);
      return `Δ = ${delta.toFixed(2)} | ریشه‌ها: x₁ = ${x1.toFixed(4)} ، x₂ = ${x2.toFixed(4)}`;
    }
    if (delta === 0) {
      return `ریشه مضاعف: x = ${(-qb / (2 * qa)).toFixed(4)}`;
    }
    const re = (-qb / (2 * qa)).toFixed(3);
    const im = (Math.sqrt(-delta) / (2 * qa)).toFixed(3);
    return `ریشه‌های مختلط: ${re} ± ${im}i`;
  }, [qa, qb, qc]);

  const vecStats = useMemo(() => {
    const magA = Math.sqrt(ax * ax + ay * ay + az * az);
    const magB = Math.sqrt(bx * bx + by * by + bz * bz);
    const dot = ax * bx + ay * by + az * bz;
    const cx = ay * bz - az * by;
    const cy = az * bx - ax * bz;
    const cz = ax * by - ay * bx;
    const cos = magA * magB > 0 ? Math.max(-1, Math.min(1, dot / (magA * magB))) : 0;
    const deg = (Math.acos(cos) * 180) / Math.PI;
    return { magA, magB, dot, cross: `(${cx}, ${cy}, ${cz})`, deg };
  }, [ax, ay, az, bx, by, bz]);

  const plotData = useMemo(() => {
    const pts: { x: number; y: number }[] = [];
    for (let x = -10; x <= 10; x += 0.5) {
      try {
        const y = Number(evaluate(fnExpr, { x }));
        if (Number.isFinite(y) && Math.abs(y) < 1000) {
          pts.push({ x, y: Math.round(y * 1000) / 1000 });
        }
      } catch {
        break;
      }
    }
    return pts;
  }, [fnExpr]);

  const motionData = useMemo(() => {
    const pts: { t: number; x: number; v: number; a: number }[] = [];
    for (let t = 0; t <= 10; t += 1) {
      pts.push({
        t,
        x: Math.round((mv0 * t + 0.5 * ma * t * t) * 10) / 10,
        v: Math.round((mv0 + ma * t) * 10) / 10,
        a: ma,
      });
    }
    return pts;
  }, [mv0, ma]);

  const prodVal = eaVal * ebVal;
  const prodRel = Math.sqrt((eaErr / (eaVal || 1)) ** 2 + (ebErr / (ebVal || 1)) ** 2);
  const prodAbs = Math.abs(prodVal) * prodRel;

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div>
        <Link href="/" className="text-xs text-blue-600 dark:text-cyan-400 hover:underline">
          ← بازگشت به خانه
        </Link>
        <h1 className="text-2xl sm:text-3xl font-extrabold mt-1 flex items-center gap-2">
          <Calculator className="w-7 h-7 text-blue-500" />
          ماشین‌حساب علمی و جعبه ابزار فیزیک
        </h1>
        <p className="text-sm text-[var(--text-muted)] mt-1">
          ۸ ابزار محاسباتی دقیق با موتور ایمن math.js و نمودارهای تعاملی Recharts.
        </p>
      </div>

      {/* Tabs */}
      <div className="flex overflow-x-auto gap-1.5 pb-1">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`px-3 py-2 rounded-xl border text-xs font-semibold whitespace-nowrap cursor-pointer shrink-0 ${
              tab === t.id
                ? "bg-blue-600 text-white border-blue-600"
                : "bg-[var(--bg-surface)] border-[var(--border-subtle)] hover:border-blue-400"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="academy-card rounded-3xl p-5 sm:p-7 space-y-5">
        {tab === "calc" && (
          <div className="space-y-4">
            <h2 className="font-bold text-base">ماشین‌حساب علمی پیشرفته</h2>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                value={expr}
                onChange={(e) => setExpr(e.target.value)}
                dir="ltr"
                className="flex-1 h-12 px-4 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] font-mono-math text-sm text-left"
              />
              <button
                type="button"
                onClick={evalCalc}
                className="h-12 px-6 rounded-xl bg-blue-600 text-white font-bold text-sm cursor-pointer"
              >
                محاسبه
              </button>
            </div>
            <div className="p-4 rounded-2xl bg-[var(--bg-surface-muted)] font-mono-math text-xl font-bold text-cyan-500 text-left" dir="ltr">
              = {calcOut}
            </div>
            <div className="flex flex-wrap gap-2 text-xs">
              {["sin(30 deg)", "2 * pi * sqrt(1.5 / 9.81)", "log10(1000)", "9e9 * 2e-6 * 3e-6 / 0.1^2"].map((ex) => (
                <button
                  key={ex}
                  type="button"
                  onClick={() => setExpr(ex)}
                  className="px-3 py-1.5 rounded-lg border border-[var(--border-subtle)] font-mono-math cursor-pointer"
                  dir="ltr"
                >
                  {ex}
                </button>
              ))}
            </div>
          </div>
        )}

        {tab === "solver" && (
          <div className="space-y-4">
            <h2 className="font-bold text-base">حل‌کننده دقیق معادله درجه دوم (ax² + bx + c = 0)</h2>
            <div className="grid grid-cols-3 gap-3 max-w-md">
              <NumField label="a" value={qa} onChange={setQa} />
              <NumField label="b" value={qb} onChange={setQb} />
              <NumField label="c" value={qc} onChange={setQc} />
            </div>
            <div className="p-4 rounded-2xl bg-[var(--bg-surface-muted)] font-mono-math text-sm font-bold text-emerald-500">
              {quadRoots}
            </div>
          </div>
        )}

        {tab === "units" && (
          <div className="space-y-4">
            <h2 className="font-bold text-base">تبدیل یکاهای استاندارد علمی</h2>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
              <div>
                <label className="text-xs font-bold block mb-1">مقدار</label>
                <input
                  value={uVal}
                  onChange={(e) => setUVal(e.target.value)}
                  dir="ltr"
                  className="w-full h-10 px-3 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] text-sm text-left"
                />
              </div>
              <div>
                <label className="text-xs font-bold block mb-1">از یکای</label>
                <select value={uFrom} onChange={(e) => setUFrom(e.target.value)} className="w-full h-10 px-3 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] text-sm">
                  {["km/h", "m/s", "cm", "m", "km", "g", "kg", "J", "kJ", "eV", "N", "atm", "Pa"].map((u) => (
                    <option key={u} value={u}>{u}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs font-bold block mb-1">به یکای</label>
                <select value={uTo} onChange={(e) => setUTo(e.target.value)} className="w-full h-10 px-3 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] text-sm">
                  {["m/s", "km/h", "m", "cm", "km", "kg", "g", "J", "kJ", "eV", "N", "Pa", "atm"].map((u) => (
                    <option key={u} value={u}>{u}</option>
                  ))}
                </select>
              </div>
              <button
                type="button"
                onClick={convertUnit}
                className="h-10 px-5 rounded-xl bg-blue-600 text-white text-xs font-bold cursor-pointer"
              >
                تبدیل
              </button>
            </div>
            <div className="p-4 rounded-2xl bg-[var(--bg-surface-muted)] font-mono-math text-lg font-bold text-cyan-500 text-left" dir="ltr">
              {uRes}
            </div>
          </div>
        )}

        {tab === "vectors" && (
          <div className="space-y-4">
            <h2 className="font-bold text-base">محاسبات برداری سه‌بعدی (ضرب داخلی، ضرب خارجی، زاویه)</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-3.5 rounded-2xl bg-[var(--bg-surface-muted)] space-y-2">
                <div className="text-xs font-bold">بردار A</div>
                <div className="grid grid-cols-3 gap-2">
                  <NumField label="Ax" value={ax} onChange={setAx} />
                  <NumField label="Ay" value={ay} onChange={setAy} />
                  <NumField label="Az" value={az} onChange={setAz} />
                </div>
              </div>
              <div className="p-3.5 rounded-2xl bg-[var(--bg-surface-muted)] space-y-2">
                <div className="text-xs font-bold">بردار B</div>
                <div className="grid grid-cols-3 gap-2">
                  <NumField label="Bx" value={bx} onChange={setBx} />
                  <NumField label="By" value={by} onChange={setBy} />
                  <NumField label="Bz" value={bz} onChange={setBz} />
                </div>
              </div>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <StatTile title="|A|" value={vecStats.magA.toFixed(3)} />
              <StatTile title="|B|" value={vecStats.magB.toFixed(3)} />
              <StatTile title="A · B (داخلی)" value={vecStats.dot.toFixed(2)} />
              <StatTile title="زاویه (درجه)" value={`${vecStats.deg.toFixed(1)}°`} />
            </div>
            <div className="p-3 rounded-xl bg-blue-500/10 border border-blue-500/20 text-xs font-mono-math">
              A × B = {vecStats.cross}
            </div>
          </div>
        )}

        {tab === "plot" && (
          <div className="space-y-4">
            <h2 className="font-bold text-base">رسم تعاملی نمودار تابع f(x)</h2>
            <input
              value={fnExpr}
              onChange={(e) => setFnExpr(e.target.value)}
              dir="ltr"
              className="w-full max-w-md h-10 px-3 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] font-mono-math text-sm text-left"
              placeholder="sin(x)"
            />
            <div className="h-72 w-full" dir="ltr">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={plotData}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                  <XAxis dataKey="x" stroke="#94a3b8" />
                  <YAxis stroke="#94a3b8" />
                  <Tooltip />
                  <Line type="monotone" dataKey="y" stroke="#06b6d4" strokeWidth={2.5} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        {tab === "motion" && (
          <div className="space-y-4">
            <h2 className="font-bold text-base">تحلیل همزمان نمودارهای حرکت (x-t و v-t)</h2>
            <div className="grid grid-cols-2 gap-3 max-w-sm">
              <NumField label="سرعت اولیه v₀ (m/s)" value={mv0} onChange={setMv0} />
              <NumField label="شتاب ثابت a (m/s²)" value={ma} onChange={setMa} />
            </div>
            <div className="h-72 w-full" dir="ltr">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={motionData}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                  <XAxis dataKey="t" stroke="#94a3b8" />
                  <YAxis stroke="#94a3b8" />
                  <Tooltip />
                  <Line type="monotone" dataKey="x" name="مکان (m)" stroke="#3b82f6" strokeWidth={2.5} />
                  <Line type="monotone" dataKey="v" name="سرعت (m/s)" stroke="#f59e0b" strokeWidth={2.5} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        {tab === "error" && (
          <div className="space-y-4">
            <h2 className="font-bold text-base">محاسبه خطا و انتشار عدم قطعیت (Z = A × B)</h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <NumField label="مقدار A" value={eaVal} onChange={setEaVal} />
              <NumField label="عدم قطعیت δA" value={eaErr} onChange={setEaErr} />
              <NumField label="مقدار B" value={ebVal} onChange={setEbVal} />
              <NumField label="عدم قطعیت δB" value={ebErr} onChange={setEbErr} />
            </div>
            <div className="p-4 rounded-2xl bg-[var(--bg-surface-muted)] space-y-1 text-sm font-mono-math">
              <div>Z = {prodVal.toFixed(3)} ± {prodAbs.toFixed(3)}</div>
              <div className="text-xs text-cyan-500">خطای نسبی کل: {(prodRel * 100).toFixed(2)}%</div>
            </div>
          </div>
        )}

        {tab === "physics" && (
          <div className="space-y-4">
            <h2 className="font-bold text-base">ابزار سریع محاسبه دوره تناوب آونگ ساده</h2>
            <div className="grid grid-cols-2 gap-3 max-w-sm">
              <NumField label="طول آونگ L (m)" value={pLen} onChange={setPLen} />
              <NumField label="شتاب گرانش g (m/s²)" value={pGrav} onChange={setPGrav} />
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
              <StatTile title="دوره تناوب T" value={`${(2 * Math.PI * Math.sqrt(Math.max(0.01, pLen) / Math.max(0.1, pGrav))).toFixed(3)} s`} />
              <StatTile title="بسامد f" value={`${(1 / (2 * Math.PI * Math.sqrt(Math.max(0.01, pLen) / Math.max(0.1, pGrav)))).toFixed(3)} Hz`} />
              <StatTile title="بسامد زاویه‌ای ω" value={`${Math.sqrt(Math.max(0.1, pGrav) / Math.max(0.01, pLen)).toFixed(3)} rad/s`} />
            </div>
            <div className="text-xs text-[var(--text-muted)]">
              برای آزمایش‌های بصری بیشتر از <Link href="/lab" className="text-blue-500 underline">آزمایشگاه مجازی</Link> دیدن کنید ({toPersianDigits(11)} شبیه‌ساز زنده).
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function NumField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number;
  onChange: (n: number) => void;
}) {
  return (
    <div>
      <label className="text-[11px] font-bold block mb-1">{label}</label>
      <input
        type="number"
        step="any"
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        dir="ltr"
        className="w-full h-10 px-2.5 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] text-xs text-left font-mono-math"
      />
    </div>
  );
}

function StatTile({ title, value }: { title: string; value: string }) {
  return (
    <div className="rounded-xl bg-[var(--bg-surface-muted)] p-3 text-center">
      <div className="text-[11px] text-[var(--text-muted)]">{title}</div>
      <div className="text-base font-bold font-mono-math text-cyan-500 mt-1">{value}</div>
    </div>
  );
}
