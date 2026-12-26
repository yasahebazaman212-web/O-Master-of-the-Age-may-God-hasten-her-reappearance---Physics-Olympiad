"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { FlaskConical, Play, Pause, RotateCcw } from "lucide-react";
import { MathFormula } from "@/components/ui/MathText";
import { toPersianDigits } from "@/lib/utils";

type ExperimentId =
  | "projectile"
  | "incline"
  | "freefall"
  | "collision"
  | "circular"
  | "pendulum"
  | "circuit"
  | "efield"
  | "bfield"
  | "wave"
  | "optics";

const EXPERIMENTS: { id: ExperimentId; title: string; formula: string }[] = [
  { id: "projectile", title: "۱. حرکت پرتابی", formula: "R = \\frac{v_0^2 \\sin(2\\theta)}{g}" },
  { id: "incline", title: "۲. سطح شیب‌دار", formula: "a = g(\\sin\\theta - \\mu_k\\cos\\theta)" },
  { id: "freefall", title: "۳. سقوط آزاد", formula: "y(t) = h_0 - \\frac{1}{2}gt^2" },
  { id: "collision", title: "۴. برخورد اجسام", formula: "m_1 v_1 + m_2 v_2 = m_1 v_1' + m_2 v_2'" },
  { id: "circular", title: "۵. حرکت دایره‌ای", formula: "a_c = \\frac{v^2}{r}" },
  { id: "pendulum", title: "۶. آونگ ساده", formula: "T = 2\\pi\\sqrt{\\frac{L}{g}}" },
  { id: "circuit", title: "۷. مدارهای الکتریکی", formula: "I = \\frac{V}{R_{\\text{eq}}}" },
  { id: "efield", title: "۸. میدان الکتریکی", formula: "\\vec{E} = k\\sum\\frac{q_i}{r_i^2}\\hat{r}_i" },
  { id: "bfield", title: "۹. میدان مغناطیسی", formula: "r = \\frac{mv}{|q|B}" },
  { id: "wave", title: "۱۰. موج و تداخل", formula: "y = A_1\\sin(kx-\\omega t) + A_2\\sin(kx-\\omega t+\\phi)" },
  { id: "optics", title: "۱۱. اپتیک و شکست اسنل", formula: "n_1\\sin\\theta_1 = n_2\\sin\\theta_2" },
];

export default function VirtualLabPage() {
  const [exp, setExp] = useState<ExperimentId>("projectile");
  const [running, setRunning] = useState(true);
  const [simTime, setSimTime] = useState(0);

  // Shared tunable parameters
  const [v0, setV0] = useState(25);
  const [angle, setAngle] = useState(45);
  const [gravity, setGravity] = useState(9.8);
  const [mu, setMu] = useState(0.15);
  const [length, setLength] = useState(1.6);
  const [m1, setM1] = useState(4);
  const [m2, setM2] = useState(2);
  const [voltage, setVoltage] = useState(12);
  const [r1, setR1] = useState(6);
  const [r2, setR2] = useState(12);
  const [seriesMode, setSeriesMode] = useState(false);
  const [phase, setPhase] = useState(0);
  const [n1, setN1] = useState(1.0);
  const [n2, setN2] = useState(1.5);
  const [bField, setBField] = useState(1.2);
  const [chargeSign, setChargeSign] = useState(1);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const timeRef = useRef(0);

  useEffect(() => {
    timeRef.current = 0;
    setSimTime(0);
  }, [exp, v0, angle, mu, length, m1, m2]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let rafId = 0;
    let last = performance.now();

    const draw = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (running) {
        timeRef.current += dt;
        setSimTime(timeRef.current);
      }
      const t = timeRef.current;
      const W = canvas.width;
      const H = canvas.height;

      // Clear scientific deep slate canvas
      ctx.fillStyle = "#091224";
      ctx.fillRect(0, 0, W, H);

      // Subtle coordinate grid
      ctx.strokeStyle = "rgba(56, 189, 248, 0.08)";
      ctx.lineWidth = 1;
      for (let x = 0; x < W; x += 40) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, H);
        ctx.stroke();
      }
      for (let y = 0; y < H; y += 40) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(W, y);
        ctx.stroke();
      }

      if (exp === "projectile") {
        const rad = (angle * Math.PI) / 180;
        const vx = v0 * Math.cos(rad);
        const vy = v0 * Math.sin(rad);
        const totalT = Math.max(0.2, (2 * vy) / gravity);
        const localT = t % (totalT + 0.5);
        const scale = 6.2;
        const ox = 55;
        const oy = H - 45;

        // Ground
        ctx.strokeStyle = "#475569";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(20, oy);
        ctx.lineTo(W - 20, oy);
        ctx.stroke();

        // Trajectory path
        ctx.strokeStyle = "#06b6d4";
        ctx.lineWidth = 2.5;
        ctx.setLineDash([6, 4]);
        ctx.beginPath();
        for (let st = 0; st <= totalT; st += totalT / 80) {
          const px = ox + vx * st * scale;
          const py = oy - (vy * st - 0.5 * gravity * st * st) * scale;
          if (st === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
        ctx.setLineDash([]);

        // Ball
        const clamped = Math.min(localT, totalT);
        const bx = ox + vx * clamped * scale;
        const by = oy - (vy * clamped - 0.5 * gravity * clamped * clamped) * scale;
        ctx.fillStyle = "#f59e0b";
        ctx.beginPath();
        ctx.arc(bx, by, 9, 0, Math.PI * 2);
        ctx.fill();

        // Velocity vector arrow
        const curVy = vy - gravity * clamped;
        ctx.strokeStyle = "#34d399";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(bx, by);
        ctx.lineTo(bx + vx * 1.4, by - curVy * 1.4);
        ctx.stroke();
      } else if (exp === "incline") {
        const rad = (angle * Math.PI) / 180;
        const a = Math.max(0, gravity * (Math.sin(rad) - mu * Math.cos(rad)));
        const baseY = H - 45;
        const baseX = 110;
        const planeLen = 360;
        const topX = baseX + planeLen * Math.cos(rad);
        const topY = baseY - planeLen * Math.sin(rad);

        // Wedge
        ctx.fillStyle = "rgba(37, 99, 235, 0.25)";
        ctx.strokeStyle = "#3b82f6";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(baseX, baseY);
        ctx.lineTo(topX, baseY);
        ctx.lineTo(topX, topY);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Moving block
        const s = (0.5 * a * (t % 3.5) ** 2) * 45;
        const dist = Math.min(planeLen - 50, s);
        const bx = topX - (dist + 25) * Math.cos(rad);
        const by = topY + (dist + 25) * Math.sin(rad);

        ctx.save();
        ctx.translate(bx, by);
        ctx.rotate(-rad);
        ctx.fillStyle = "#f59e0b";
        ctx.fillRect(-18, -32, 36, 32);
        // Normal vector
        ctx.strokeStyle = "#06b6d4";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(0, -16);
        ctx.lineTo(0, -68);
        ctx.stroke();
        // Friction vector
        ctx.strokeStyle = "#f43f5e";
        ctx.beginPath();
        ctx.moveTo(0, -16);
        ctx.lineTo(42, -16);
        ctx.stroke();
        ctx.restore();
      } else if (exp === "freefall") {
        const h0 = 320;
        const cyc = t % 2.4;
        const yPhys = 0.5 * gravity * cyc * cyc * 14;
        const ballY = Math.min(H - 55, 45 + yPhys);
        ctx.strokeStyle = "#475569";
        ctx.beginPath();
        ctx.moveTo(80, H - 45);
        ctx.lineTo(W - 80, H - 45);
        ctx.stroke();
        ctx.fillStyle = "#38bdf8";
        ctx.beginPath();
        ctx.arc(W / 2, ballY, 13, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#94a3b8";
        ctx.font = "13px JetBrains Mono";
        ctx.fillText(`v = ${(gravity * cyc).toFixed(1)} m/s`, W / 2 + 28, ballY + 4);
        void h0;
      } else if (exp === "collision") {
        const v1i = v0 * 3.5;
        const v1f = ((m1 - m2) / (m1 + m2)) * v1i;
        const v2f = ((2 * m1) / (m1 + m2)) * v1i;
        const cycle = t % 3.2;
        const mid = W / 2;
        const hitT = 1.4;
        let x1 = 100 + v1i * cycle;
        let x2 = mid;
        if (cycle > hitT) {
          const dt2 = cycle - hitT;
          x1 = mid - 20 + v1f * dt2;
          x2 = mid + 20 + v2f * dt2;
        } else {
          x1 = mid - 20 - v1i * (hitT - cycle);
        }
        ctx.strokeStyle = "#475569";
        ctx.beginPath();
        ctx.moveTo(30, H / 2 + 22);
        ctx.lineTo(W - 30, H / 2 + 22);
        ctx.stroke();
        ctx.fillStyle = "#3b82f6";
        ctx.fillRect(x1 - 22, H / 2 - 22, 44, 44);
        ctx.fillStyle = "#f59e0b";
        ctx.fillRect(x2 - 18, H / 2 - 18, 36, 40);
      } else if (exp === "circular") {
        const cx = W / 2;
        const cy = H / 2;
        const r = 105;
        const omega = v0 / 12;
        const th = omega * t;
        const px = cx + r * Math.cos(th);
        const py = cy + r * Math.sin(th);
        ctx.strokeStyle = "rgba(6,182,212,0.5)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.stroke();
        // Centripetal vector
        ctx.strokeStyle = "#f43f5e";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(cx, cy);
        ctx.stroke();
        // Tangential velocity
        ctx.strokeStyle = "#10b981";
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(px - Math.sin(th) * 55, py + Math.cos(th) * 55);
        ctx.stroke();
        ctx.fillStyle = "#f59e0b";
        ctx.beginPath();
        ctx.arc(px, py, 10, 0, Math.PI * 2);
        ctx.fill();
      } else if (exp === "pendulum") {
        const px0 = W / 2;
        const py0 = 42;
        const omega = Math.sqrt(gravity / length);
        const th0 = (angle * Math.PI) / 180;
        const th = th0 * Math.cos(omega * t);
        const Lpx = length * 115;
        const bx = px0 + Lpx * Math.sin(th);
        const by = py0 + Lpx * Math.cos(th);
        ctx.strokeStyle = "#cbd5e1";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(px0, py0);
        ctx.lineTo(bx, by);
        ctx.stroke();
        ctx.fillStyle = "#06b6d4";
        ctx.beginPath();
        ctx.arc(px0, py0, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#f59e0b";
        ctx.beginPath();
        ctx.arc(bx, by, 14, 0, Math.PI * 2);
        ctx.fill();
      } else if (exp === "circuit") {
        const req = seriesMode ? r1 + r2 : (r1 * r2) / (r1 + r2);
        const I = voltage / req;
        ctx.strokeStyle = "#38bdf8";
        ctx.lineWidth = 3;
        ctx.strokeRect(120, 75, W - 240, H - 150);
        // Battery symbol left
        ctx.fillStyle = "#091224";
        ctx.fillRect(105, H / 2 - 20, 30, 40);
        ctx.strokeStyle = "#f59e0b";
        ctx.beginPath();
        ctx.moveTo(100, H / 2 - 8);
        ctx.lineTo(140, H / 2 - 8);
        ctx.moveTo(110, H / 2 + 8);
        ctx.lineTo(130, H / 2 + 8);
        ctx.stroke();
        // Resistors
        ctx.fillStyle = "#1e293b";
        ctx.fillRect(W / 2 - 90, 57, 70, 36);
        ctx.strokeRect(W / 2 - 90, 57, 70, 36);
        ctx.fillRect(W / 2 + 20, seriesMode ? 57 : H - 93, 70, 36);
        ctx.strokeRect(W / 2 + 20, seriesMode ? 57 : H - 93, 70, 36);
        // Animated charge dots
        const speed = Math.min(200, I * 26);
        const perim = 2 * (W - 240) + 2 * (H - 150);
        for (let k = 0; k < 12; k++) {
          const d = (t * speed + (k * perim) / 12) % perim;
          const rw = W - 240;
          const rh = H - 150;
          let ex = 120;
          let ey = 75;
          if (d < rw) ex = 120 + d;
          else if (d < rw + rh) {
            ex = 120 + rw;
            ey = 75 + (d - rw);
          } else if (d < 2 * rw + rh) {
            ex = 120 + rw - (d - rw - rh);
            ey = 75 + rh;
          } else {
            ey = 75 + rh - (d - 2 * rw - rh);
          }
          ctx.fillStyle = "#fbbf24";
          ctx.beginPath();
          ctx.arc(ex, ey, 4, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = "#e2e8f0";
        ctx.font = "13px JetBrains Mono";
        ctx.fillText(`R1=${r1}Ω`, W / 2 - 80, 80);
        ctx.fillText(`R2=${r2}Ω`, W / 2 + 30, seriesMode ? 80 : H - 70);
      } else if (exp === "efield") {
        const c1 = { x: W / 2 - 110, y: H / 2, q: 1 };
        const c2 = { x: W / 2 + 110, y: H / 2, q: -1 };
        for (let gx = 40; gx < W; gx += 38) {
          for (let gy = 40; gy < H; gy += 38) {
            let ex = 0;
            let ey = 0;
            for (const c of [c1, c2]) {
              const dx = gx - c.x;
              const dy = gy - c.y;
              const r2v = Math.max(400, dx * dx + dy * dy);
              const r = Math.sqrt(r2v);
              ex += (c.q * dx) / (r2v * r);
              ey += (c.q * dy) / (r2v * r);
            }
            const mag = Math.sqrt(ex * ex + ey * ey) || 1;
            const len = Math.min(20, mag * 6500);
            ctx.strokeStyle = "rgba(6, 182, 212, 0.72)";
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.moveTo(gx, gy);
            ctx.lineTo(gx + (ex / mag) * len, gy + (ey / mag) * len);
            ctx.stroke();
          }
        }
        ctx.fillStyle = "#ef4444";
        ctx.beginPath();
        ctx.arc(c1.x, c1.y, 16, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#3b82f6";
        ctx.beginPath();
        ctx.arc(c2.x, c2.y, 16, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#fff";
        ctx.font = "bold 16px sans-serif";
        ctx.fillText("+", c1.x - 5, c1.y + 6);
        ctx.fillText("−", c2.x - 5, c2.y + 6);
      } else if (exp === "bfield") {
        // Uniform B dots/crosses
        ctx.fillStyle = "rgba(148, 163, 184, 0.45)";
        ctx.font = "14px JetBrains Mono";
        for (let x = 35; x < W; x += 55) {
          for (let y = 35; y < H; y += 55) {
            ctx.fillText("×", x, y);
          }
        }
        const R = Math.min(120, Math.max(35, (m1 * v0) / (Math.max(0.4, bField) * 1.4)));
        const omega = (chargeSign * v0) / Math.max(30, R);
        const cx = W / 2;
        const cy = H / 2;
        const px = cx + R * Math.cos(omega * t * 3);
        const py = cy + R * Math.sin(omega * t * 3);
        ctx.strokeStyle = "rgba(16, 185, 129, 0.45)";
        ctx.setLineDash([5, 4]);
        ctx.beginPath();
        ctx.arc(cx, cy, R, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = chargeSign > 0 ? "#ef4444" : "#3b82f6";
        ctx.beginPath();
        ctx.arc(px, py, 10, 0, Math.PI * 2);
        ctx.fill();
      } else if (exp === "wave") {
        const midY = H / 2;
        const phRad = (phase * Math.PI) / 180;
        const drawCurve = (color: string, fn: (x: number) => number, lw = 2) => {
          ctx.strokeStyle = color;
          ctx.lineWidth = lw;
          ctx.beginPath();
          for (let x = 0; x <= W; x += 4) {
            const y = midY - fn(x);
            if (x === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.stroke();
        };
        drawCurve("rgba(56, 189, 248, 0.45)", (x) => 36 * Math.sin(0.032 * x - t * 4), 1.5);
        drawCurve("rgba(245, 158, 11, 0.45)", (x) => 36 * Math.sin(0.032 * x - t * 4 + phRad), 1.5);
        drawCurve("#10b981", (x) => 36 * Math.sin(0.032 * x - t * 4) + 36 * Math.sin(0.032 * x - t * 4 + phRad), 3);
      } else if (exp === "optics") {
        const midY = H / 2;
        const cx = W / 2;
        ctx.fillStyle = "rgba(14, 165, 233, 0.16)";
        ctx.fillRect(0, midY, W, midY);
        ctx.strokeStyle = "#38bdf8";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, midY);
        ctx.lineTo(W, midY);
        ctx.stroke();
        // Normal
        ctx.strokeStyle = "rgba(255,255,255,0.35)";
        ctx.setLineDash([5, 5]);
        ctx.beginPath();
        ctx.moveTo(cx, 20);
        ctx.lineTo(cx, H - 20);
        ctx.stroke();
        ctx.setLineDash([]);
        // Incident ray
        const th1 = (angle * Math.PI) / 180;
        ctx.strokeStyle = "#f59e0b";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(cx - Math.sin(th1) * 165, midY - Math.cos(th1) * 165);
        ctx.lineTo(cx, midY);
        ctx.stroke();
        // Refracted or TIR
        const sinTh2 = (n1 / n2) * Math.sin(th1);
        if (Math.abs(sinTh2) <= 1) {
          const th2 = Math.asin(sinTh2);
          ctx.strokeStyle = "#06b6d4";
          ctx.beginPath();
          ctx.moveTo(cx, midY);
          ctx.lineTo(cx + Math.sin(th2) * 165, midY + Math.cos(th2) * 165);
          ctx.stroke();
        } else {
          // Total internal reflection
          ctx.strokeStyle = "#f43f5e";
          ctx.beginPath();
          ctx.moveTo(cx, midY);
          ctx.lineTo(cx + Math.sin(th1) * 165, midY - Math.cos(th1) * 165);
          ctx.stroke();
        }
      }

      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, [exp, running, v0, angle, gravity, mu, length, m1, m2, voltage, r1, r2, seriesMode, phase, n1, n2, bField, chargeSign]);

  const activeMeta = EXPERIMENTS.find((e) => e.id === exp) ?? EXPERIMENTS[0];

  // Computed Readout
  const readout = (() => {
    const rad = (angle * Math.PI) / 180;
    if (exp === "projectile") {
      return `برد افقی: ${((v0 * v0 * Math.sin(2 * rad)) / gravity).toFixed(2)} m | بیشینه ارتفاع: ${((v0 * v0 * Math.sin(rad) ** 2) / (2 * gravity)).toFixed(2)} m`;
    }
    if (exp === "incline") {
      const a = Math.max(0, gravity * (Math.sin(rad) - mu * Math.cos(rad)));
      return `شتاب لغزش: ${a.toFixed(2)} m/s² | زاویه آستانه: ${(Math.atan(mu) * 180 / Math.PI).toFixed(1)}°`;
    }
    if (exp === "pendulum") {
      return `دوره تناوب (زاویه کوچک): ${(2 * Math.PI * Math.sqrt(length / gravity)).toFixed(2)} s`;
    }
    if (exp === "circuit") {
      const req = seriesMode ? r1 + r2 : (r1 * r2) / (r1 + r2);
      return `مقاومت معادل: ${req.toFixed(2)} Ω | جریان کل: ${(voltage / req).toFixed(2)} A`;
    }
    if (exp === "optics") {
      const s = (n1 / n2) * Math.sin(rad);
      return Math.abs(s) <= 1
        ? `زاویه شکست: ${((Math.asin(s) * 180) / Math.PI).toFixed(1)}°`
        : "بازتاب داخلی کلی رخ داده است!";
    }
    return `زمان شبیه‌سازی: ${simTime.toFixed(1)} s`;
  })();

  return (
    <div className="max-w-7xl mx-auto space-y-5">
      <div>
        <Link href="/" className="text-xs text-blue-600 dark:text-cyan-400 hover:underline">
          ← بازگشت به خانه
        </Link>
        <h1 className="text-2xl sm:text-3xl font-extrabold mt-1 flex items-center gap-2">
          <FlaskConical className="w-7 h-7 text-teal-500" />
          آزمایشگاه مجازی تعاملی فیزیک (۱۱ آزمایش)
        </h1>
        <p className="text-sm text-[var(--text-muted)] mt-1">
          پارامترها را تغییر دهید و رفتار واقعی بردارها، نیروها، امواج و پرتوها را به‌صورت زنده مشاهده کنید.
        </p>
      </div>

      {/* Experiment Selector Strip */}
      <div className="flex overflow-x-auto gap-2 pb-1">
        {EXPERIMENTS.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setExp(item.id)}
            className={`px-3 py-2 rounded-xl border text-xs font-semibold whitespace-nowrap cursor-pointer shrink-0 transition-all ${
              exp === item.id
                ? "bg-teal-600 text-white border-teal-600 shadow-sm"
                : "bg-[var(--bg-surface)] border-[var(--border-subtle)] hover:border-teal-400"
            }`}
          >
            {item.title}
          </button>
        ))}
      </div>

      {/* Simulator Canvas + Controls */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 academy-card rounded-3xl p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-bold text-base">{activeMeta.title}</h2>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setRunning((r) => !r)}
                className="px-3 py-1.5 rounded-lg bg-blue-600 text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
              >
                {running ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                {running ? "توقف" : "اجرا"}
              </button>
              <button
                type="button"
                onClick={() => {
                  timeRef.current = 0;
                  setSimTime(0);
                }}
                className="px-3 py-1.5 rounded-lg border border-[var(--border-subtle)] text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" /> بازنشانی
              </button>
            </div>
          </div>

          <div className="rounded-2xl overflow-hidden border border-cyan-500/20">
            <canvas
              ref={canvasRef}
              width={700}
              height={340}
              className="w-full h-auto block"
            />
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 rounded-xl bg-[var(--bg-surface-muted)] text-xs font-semibold">
            <span className="text-teal-600 dark:text-teal-300 tabular-nums">{readout}</span>
            <MathFormula latex={activeMeta.formula} className="text-xs" />
          </div>
        </div>

        {/* Live Sliders Panel */}
        <aside className="academy-card rounded-3xl p-5 space-y-4">
          <h3 className="font-bold text-sm border-b border-[var(--border-subtle)] pb-2">
            کنترل پارامترها
          </h3>

          {(exp === "projectile" || exp === "circular" || exp === "collision" || exp === "bfield") && (
            <Slider label={`سرعت اولیه (${toPersianDigits(v0)} m/s)`} value={v0} min={5} max={40} step={1} onChange={setV0} />
          )}
          {(exp === "projectile" || exp === "incline" || exp === "pendulum" || exp === "optics") && (
            <Slider label={`زاویه (${toPersianDigits(angle)}°)`} value={angle} min={5} max={80} step={1} onChange={setAngle} />
          )}
          {(exp === "projectile" || exp === "incline" || exp === "freefall" || exp === "pendulum") && (
            <Slider label={`شتاب گرانش (${toPersianDigits(gravity.toFixed(1))} m/s²)`} value={gravity} min={1.6} max={20} step={0.2} onChange={setGravity} />
          )}
          {exp === "incline" && (
            <Slider label={`ضریب اصطکاک جنبشی (${toPersianDigits(mu.toFixed(2))})`} value={mu} min={0} max={0.8} step={0.05} onChange={setMu} />
          )}
          {exp === "pendulum" && (
            <Slider label={`طول آونگ (${toPersianDigits(length.toFixed(1))} m)`} value={length} min={0.5} max={2.5} step={0.1} onChange={setLength} />
          )}
          {(exp === "collision" || exp === "bfield") && (
            <Slider label={`جرم m₁ (${toPersianDigits(m1)} kg)`} value={m1} min={1} max={10} step={1} onChange={setM1} />
          )}
          {exp === "collision" && (
            <Slider label={`جرم m₂ (${toPersianDigits(m2)} kg)`} value={m2} min={1} max={10} step={1} onChange={setM2} />
          )}
          {exp === "circuit" && (
            <>
              <Slider label={`ولتاژ باتری (${toPersianDigits(voltage)} V)`} value={voltage} min={3} max={36} step={1} onChange={setVoltage} />
              <Slider label={`مقاومت R₁ (${toPersianDigits(r1)} Ω)`} value={r1} min={2} max={24} step={1} onChange={setR1} />
              <Slider label={`مقاومت R₂ (${toPersianDigits(r2)} Ω)`} value={r2} min={2} max={24} step={1} onChange={setR2} />
              <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
                <input
                  type="checkbox"
                  checked={seriesMode}
                  onChange={(e) => setSeriesMode(e.target.checked)}
                  className="accent-teal-500"
                />
                اتصال سری (تیک برداشته = موازی)
              </label>
            </>
          )}
          {exp === "wave" && (
            <Slider label={`اختلاف فاز (${toPersianDigits(phase)}°)`} value={phase} min={0} max={180} step={5} onChange={setPhase} />
          )}
          {exp === "optics" && (
            <>
              <Slider label={`ضریب شکست محیط ۱ (${toPersianDigits(n1.toFixed(2))})`} value={n1} min={1.0} max={2.0} step={0.05} onChange={setN1} />
              <Slider label={`ضریب شکست محیط ۲ (${toPersianDigits(n2.toFixed(2))})`} value={n2} min={1.0} max={2.4} step={0.05} onChange={setN2} />
            </>
          )}
          {exp === "bfield" && (
            <>
              <Slider label={`میدان مغناطیسی B (${toPersianDigits(bField.toFixed(1))} T)`} value={bField} min={0.4} max={3.0} step={0.1} onChange={setBField} />
              <button
                type="button"
                onClick={() => setChargeSign((s) => -s)}
                className="w-full py-2 rounded-xl border border-[var(--border-subtle)] text-xs font-bold cursor-pointer"
              >
                علامت بار: {chargeSign > 0 ? "مثبت (+)" : "منفی (−)"}
              </button>
            </>
          )}
          {exp === "efield" && (
            <div className="text-xs text-[var(--text-secondary)] leading-6">
              میدان یک دوقطبی الکتریکی (+q و −q) با بردارهای جهت‌دار در تمام نقاط صفحه ترسیم شده است. خطوط میدان همواره از بار مثبت خارج و به بار منفی وارد می‌شوند.
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}

function Slider({
  label,
  value,
  min,
  max,
  step,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (val: number) => void;
}) {
  return (
    <div className="space-y-1.5">
      <div className="text-xs font-semibold">{label}</div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full accent-teal-500 cursor-pointer"
      />
    </div>
  );
}
