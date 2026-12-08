import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUpRight, BarChart3, CandlestickChart, Layers, Activity,
  Shield, Zap, Crosshair, Globe2,
} from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { MountAlgoLogo } from './MountAlgoLogo';

interface LandingPageProps {
  onEnterTerminal: () => void;
}

function hexToRgb(hex: string, fallback: [number, number, number]): [number, number, number] {
  if (!hex) return fallback;
  let c = hex.replace('#', '');
  if (c.length === 3) c = c.split('').map(x => x + x).join('');
  if (c.length !== 6) return fallback;
  const n = parseInt(c, 16);
  if (Number.isNaN(n)) return fallback;
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/* ─── brand wordmark: identical treatment to the splash screen ────────── */

function Wordmark({ className = '' }: { className?: string }) {
  return (
    <span
      className={`font-black italic tracking-wider leading-none animate-text-slash ${className}`}
      style={{
        fontFamily: 'system-ui, -apple-system, sans-serif',
        color: 'transparent',
        WebkitBackgroundClip: 'text',
        backgroundClip: 'text',
      }}
    >
      𝙈𝙤𝙪𝙣𝙩𝘼𝙡𝙜𝙤
    </span>
  );
}

/* ─── shared primitives (flat, hairline, no glow) ─────────────────────── */

function Kicker({ children, color }: { children: React.ReactNode; color?: string }) {
  return (
    <span
      className="block text-[11px] font-medium uppercase tracking-[0.18em]"
      style={{ color: color ?? 'rgba(255,255,255,0.4)' }}
    >
      {children}
    </span>
  );
}

function rgbaOf(hex: string, a: number): string {
  const [r, g, b] = hexToRgb(hex, [255, 255, 255]);
  return `rgba(${r},${g},${b},${a})`;
}

/* dark surface, white text, drifting gradient border + light bloom */

function PrimaryButton({
  children,
  onClick,
  accent,
  counter,
  pale,
  surface,
}: {
  children: React.ReactNode;
  onClick: () => void;
  accent: string;
  counter: string;
  pale: string;
  surface: string;
}) {
  return (
    <span className="group relative inline-flex align-middle">
      {/* soft light bloom around the button */}
      <span
        aria-hidden
        className="pointer-events-none absolute -inset-2 rounded-xl blur-[10px] opacity-60 transition-opacity duration-300 group-hover:opacity-100"
        style={{ background: `radial-gradient(58% 58% at 50% 50%, ${rgbaOf(accent, 0.55)} 0%, transparent 72%)` }}
      />

      <span
        className="relative inline-flex rounded-md p-[1.5px] overflow-hidden transition-shadow duration-300"
        style={{ boxShadow: `0 6px 20px -8px ${rgbaOf(accent, 0.5)}` }}
      >
        {/* gradient border, slowly rotating so the colour travels */}
        <span
          aria-hidden
          className="landing-border-spin absolute left-1/2 top-1/2 h-[320%] w-[320%]"
          style={{
            background: `conic-gradient(from 0deg, ${accent} 0%, ${pale} 20%, ${counter} 42%, ${accent} 58%, ${pale} 78%, ${counter} 92%, ${accent} 100%)`,
          }}
        />

        <button
          onClick={onClick}
          className="relative z-10 inline-flex items-center justify-center gap-1.5 h-10 px-4 rounded-[5px] text-[13px] font-semibold text-white overflow-hidden transition-[background-image] duration-300"
          style={{
            backgroundColor: surface,
            backgroundImage: 'linear-gradient(180deg, rgba(255,255,255,0.08) 0%, rgba(255,255,255,0.01) 58%)',
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.backgroundImage = 'linear-gradient(180deg, rgba(255,255,255,0.14) 0%, rgba(255,255,255,0.03) 58%)';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.backgroundImage = 'linear-gradient(180deg, rgba(255,255,255,0.08) 0%, rgba(255,255,255,0.01) 58%)';
          }}
        >
          {/* sweeping sheen highlight */}
          <span
            aria-hidden
            className="landing-sheen pointer-events-none absolute top-0 left-0 h-full w-[42%] -skew-x-12"
            style={{ background: 'linear-gradient(100deg, transparent 0%, rgba(255,255,255,0.22) 50%, transparent 100%)' }}
          />
          <span className="relative">{children}</span>
          <ArrowUpRight
            size={14}
            className="relative translate-y-px transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
          />
        </button>
      </span>
    </span>
  );
}

function GhostButton({ children, onClick }: { children: React.ReactNode; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="inline-flex items-center justify-center h-10 px-4 rounded-md border border-white/15 text-[13px] font-medium text-zinc-300 transition-colors hover:border-white/30 hover:text-white"
    >
      {children}
    </button>
  );
}

/* ─── hero chart preview: static, flat, hairline grid ─────────────────── */

function ChartPreview() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { palette } = useTheme();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const bull = hexToRgb(palette.bull, [34, 197, 94]);
    const bear = hexToRgb(palette.bear, [239, 68, 68]);
    const poc = hexToRgb(palette.poc, [168, 85, 247]);
    const bullCss = `rgb(${bull[0]},${bull[1]},${bull[2]})`;
    const bearCss = `rgb(${bear[0]},${bear[1]},${bear[2]})`;

    // deterministic pseudo-random so the preview never flickers
    let seed = 20260108;
    const rand = () => {
      seed = (seed * 1103515245 + 12345) & 0x7fffffff;
      return seed / 0x7fffffff;
    };

    const candles: { o: number; h: number; l: number; c: number }[] = [];
    let price = 105.2;
    for (let i = 0; i < 72; i++) {
      const o = price;
      const drift = (rand() - 0.47) * 0.32;
      const c = Math.max(100, o + drift);
      const h = Math.max(o, c) + rand() * 0.16;
      const l = Math.min(o, c) - rand() * 0.16;
      candles.push({ o, h, l, c });
      price = c;
    }

    let min = Infinity;
    let max = -Infinity;
    candles.forEach((c) => { if (c.l < min) min = c.l; if (c.h > max) max = c.h; });
    const pad = (max - min) * 0.08;

    const render = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const dpr = window.devicePixelRatio || 1;
      const w = parent.clientWidth;
      const h = parent.clientHeight;
      if (w < 10 || h < 10) return;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      const axisW = 52;
      const plotW = w - axisW;
      const top = 16;
      const bottom = h - 22;
      const plotH = bottom - top;
      const lo = min - pad;
      const hi = max + pad;
      const toY = (p: number) => top + ((hi - p) / (hi - lo)) * plotH;

      // hairline grid + price axis labels
      ctx.font = '10px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.textBaseline = 'middle';
      for (let i = 0; i <= 5; i++) {
        const y = top + (plotH / 5) * i;
        const p = hi - ((hi - lo) / 5) * i;
        ctx.strokeStyle = 'rgba(255,255,255,0.055)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(0, Math.round(y) + 0.5);
        ctx.lineTo(plotW, Math.round(y) + 0.5);
        ctx.stroke();
        ctx.fillStyle = 'rgba(255,255,255,0.35)';
        ctx.textAlign = 'left';
        ctx.fillText(p.toFixed(2), plotW + 8, y);
      }

      // volume profile on the right edge of the plot
      const buckets = 44;
      const bucketVol = new Array(buckets).fill(0);
      const bucketBuy = new Array(buckets).fill(0);
      const step = (hi - lo) / buckets;
      candles.forEach((c) => {
        const b = Math.min(buckets - 1, Math.max(0, Math.floor((c.c - lo) / step)));
        const vol = Math.abs(c.c - c.o) + 0.02;
        bucketVol[b] += vol;
        if (c.c >= c.o) bucketBuy[b] += vol;
      });
      const maxVol = Math.max(...bucketVol, 0.001);
      let pocIdx = 0;
      bucketVol.forEach((v, i) => { if (v > bucketVol[pocIdx]) pocIdx = i; });
      const profileW = Math.max(48, plotW * 0.16);

      for (let i = 0; i < buckets; i++) {
        const y = top + plotH - (i + 1) * (plotH / buckets);
        const barH = plotH / buckets - 1;
        if (barH <= 0) continue;
        const ratio = bucketVol[i] / maxVol;
        const wBar = ratio * profileW;
        const buyShare = bucketVol[i] > 0 ? bucketBuy[i] / bucketVol[i] : 0;
        const isPoc = i === pocIdx;
        ctx.fillStyle = bullCss;
        ctx.globalAlpha = isPoc ? 0.9 : 0.45;
        ctx.fillRect(plotW - wBar, y, wBar * buyShare, barH);
        ctx.fillStyle = bearCss;
        ctx.globalAlpha = isPoc ? 0.9 : 0.45;
        ctx.fillRect(plotW - wBar + wBar * buyShare, y, wBar * (1 - buyShare), barH);
        if (isPoc) {
          ctx.globalAlpha = 1;
          ctx.strokeStyle = `rgba(${poc[0]},${poc[1]},${poc[2]},0.9)`;
          ctx.lineWidth = 1;
          ctx.strokeRect(plotW - wBar, y + 0.5, wBar, Math.max(1, barH - 1));
        }
      }
      ctx.globalAlpha = 1;

      // candles
      const slot = plotW / candles.length;
      const bodyW = Math.max(2, slot * 0.62);
      candles.forEach((c, i) => {
        const x = i * slot + slot / 2;
        const up = c.c >= c.o;
        const color = up ? bullCss : bearCss;
        ctx.strokeStyle = color;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(Math.round(x) + 0.5, toY(c.h));
        ctx.lineTo(Math.round(x) + 0.5, toY(c.l));
        ctx.stroke();

        const yO = toY(c.o);
        const yC = toY(c.c);
        const bodyTop = Math.min(yO, yC);
        const bodyH = Math.max(1.5, Math.abs(yO - yC));
        ctx.fillStyle = color;
        ctx.globalAlpha = up ? 0.9 : 0.85;
        ctx.fillRect(x - bodyW / 2, bodyTop, bodyW, bodyH);
        ctx.globalAlpha = 1;
      });

      // last price marker
      const last = candles[candles.length - 1];
      const lastY = toY(last.c);
      ctx.strokeStyle = 'rgba(255,255,255,0.25)';
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(0, lastY);
      ctx.lineTo(plotW, lastY);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = bullCss;
      ctx.fillRect(plotW + 2, lastY - 8, axisW - 4, 16);
      ctx.fillStyle = '#08090c';
      ctx.textAlign = 'left';
      ctx.fillText(last.c.toFixed(2), plotW + 8, lastY);
    };

    render();
    const ro = new ResizeObserver(render);
    if (canvas.parentElement) ro.observe(canvas.parentElement);
    return () => ro.disconnect();
  }, [palette]);

  return <canvas ref={canvasRef} className="absolute inset-0 w-full h-full" />;
}

/* ─── page data ───────────────────────────────────────────────────────── */

const navLinks = [
  { label: 'Platform', href: '#platform' },
  { label: 'Charts', href: '#charts' },
  { label: 'Orderflow', href: '#orderflow' },
  { label: 'Execution', href: '#execution' },
];

const heroStats = [
  { value: '50+', label: 'Drawing tools' },
  { value: '20+', label: 'Indicators' },
  { value: '<5ms', label: 'Execution' },
  { value: '24/7', label: 'Markets' },
];

const platformStats = [
  { value: '16', label: 'Charts per workspace' },
  { value: '5', label: 'Orderflow tools' },
  { value: '1m–1D', label: 'Timeframes' },
  { value: 'Free', label: 'Demo account' },
];

const features = [
  {
    icon: CandlestickChart,
    title: 'Multi-timeframe charts',
    desc: 'Candlestick, footprint and order flow views on one canvas with 20+ built-in indicators.',
  },
  {
    icon: Layers,
    title: 'Drawing suite',
    desc: 'Trendlines, Fibonacci, Elliott Wave and pattern recognition with saved templates.',
  },
  {
    icon: BarChart3,
    title: 'Volume profile',
    desc: 'Row-level volume distribution with value area, POC and split buy/sell bars.',
  },
  {
    icon: Activity,
    title: 'Order flow analytics',
    desc: 'Footprint charts, delta, cumulative volume delta and DOM depth ladder.',
  },
  {
    icon: Shield,
    title: 'Risk management',
    desc: 'Break-even automation, trailing stops, multi-target brackets and position sizing.',
  },
  {
    icon: Zap,
    title: 'Hotkey execution',
    desc: 'Keyboard-driven order entry for scalping with configurable shortcuts.',
  },
];

const footerGroups = [
  { title: 'Platform', links: ['Charts', 'Orderflow', 'Indicators', 'Replay'] },
  { title: 'Trading', links: ['Execution', 'Risk tools', 'Journal', 'Alerts'] },
  { title: 'Resources', links: ['Documentation', 'Guides', 'Changelog', 'Status'] },
];

/* ─── page ────────────────────────────────────────────────────────────── */

export default function LandingPage({ onEnterTerminal }: LandingPageProps) {
  const { palette } = useTheme();
  const [menuOpen, setMenuOpen] = useState(false);

  const accent = useMemo(() => palette.bull || '#22c55e', [palette.bull]);
  const counterHex = palette.bear || '#179c74';
  const paleHex = palette.white || '#c4d3ff';
  const pageBg = palette.dark || '#08090c';
  // soft animated background: theme accent + theme counter color + pale theme tint
  const accentRgb = useMemo(() => hexToRgb(accent, [34, 197, 94]), [accent]);
  const counterRgb = useMemo(() => hexToRgb(palette.bear, [23, 156, 116]), [palette.bear]);
  const paleRgb = useMemo(() => hexToRgb(palette.white || '#c4d3ff', [196, 211, 255]), [palette.white]);
  const rgba = (c: [number, number, number], a: number) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;

  return (
    <div
      className="fixed inset-0 z-[100000] overflow-y-auto overflow-x-hidden text-white antialiased landing-page-root"
      style={{ backgroundColor: pageBg }}
    >
      <style>{`
        .landing-page-root { font-family: ui-sans-serif, system-ui, -apple-system, "Segoe UI", Inter, sans-serif; }
        .landing-page-root h1, .landing-page-root h2, .landing-page-root h3 { letter-spacing: -0.025em; }
        .landing-hairline { border-color: rgba(255,255,255,0.09); }
        .landing-page-root ::-webkit-scrollbar { width: 8px; }
        .landing-page-root ::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.16); border-radius: 4px; }

        /* soft drifting theme gradient */
        @keyframes landingDriftA {
          0%, 100% { transform: translate3d(0, 0, 0) scale(1); }
          50%      { transform: translate3d(8%, 6%, 0) scale(1.14); }
        }
        @keyframes landingDriftB {
          0%, 100% { transform: translate3d(0, 0, 0) scale(1.06); }
          50%      { transform: translate3d(-9%, -7%, 0) scale(1); }
        }
        @keyframes landingDriftC {
          0%, 100% { transform: translate3d(0, 0, 0) scale(1); }
          50%      { transform: translate3d(6%, -8%, 0) scale(1.1); }
        }
        .landing-drift-a { animation: landingDriftA 28s ease-in-out infinite; }
        .landing-drift-b { animation: landingDriftB 36s ease-in-out infinite; }
        .landing-drift-c { animation: landingDriftC 44s ease-in-out infinite; }

        /* travelling gradient border on the primary buttons */
        @keyframes landingBorderSpin {
          from { transform: translate(-50%, -50%) rotate(0deg); }
          to   { transform: translate(-50%, -50%) rotate(360deg); }
        }
        .landing-border-spin { animation: landingBorderSpin 6s linear infinite; }

        /* light sweep across the button surface */
        @keyframes landingSheen {
          0%   { transform: translateX(-160%) skewX(-12deg); opacity: 0; }
          18%  { opacity: 0.9; }
          55%  { opacity: 0.9; }
          100% { transform: translateX(330%) skewX(-12deg); opacity: 0; }
        }
        .landing-sheen { animation: landingSheen 4.2s ease-in-out infinite; }

        @media (prefers-reduced-motion: reduce) {
          .landing-drift-a, .landing-drift-b, .landing-drift-c,
          .landing-border-spin, .landing-sheen { animation: none; }
        }
      `}</style>

      {/* ─── soft, slowly drifting theme gradient behind everything ─── */}
      <div aria-hidden className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
        <div
          className="absolute -left-[25%] -top-[32%] h-[115vh] w-[115vw] max-w-[1500px] rounded-full blur-[120px] landing-drift-a"
          style={{ background: `radial-gradient(circle, ${rgba(accentRgb, 0.95)} 0%, ${rgba(accentRgb, 0.45)} 45%, transparent 74%)` }}
        />
        <div
          className="absolute -bottom-[26%] -right-[16%] h-[100vh] w-[100vw] max-w-[1250px] rounded-full blur-[130px] landing-drift-b"
          style={{ background: `radial-gradient(circle, ${rgba(counterRgb, 0.8)} 0%, ${rgba(counterRgb, 0.32)} 46%, transparent 74%)` }}
        />
        <div
          className="absolute left-[0%] top-[26%] h-[70vh] w-[68vw] max-w-[900px] rounded-full blur-[110px] landing-drift-c"
          style={{ background: `radial-gradient(circle, ${rgba(paleRgb, 0.32)} 0%, transparent 70%)` }}
        />
        {/* keep the edges dark so the gradient stays a mood, not a wash */}
        <div
          className="absolute inset-0"
          style={{
            background: `radial-gradient(ellipse 100% 86% at 48% 40%, transparent 0%, ${pageBg}d9 82%, ${pageBg} 100%)`,
          }}
        />
      </div>

      <div className="relative z-10">

      {/* ─── nav ─── */}
      <header className="sticky top-0 z-30 border-b landing-hairline backdrop-blur-md" style={{ backgroundColor: `${pageBg}dd` }}>
        <div className="mx-auto max-w-6xl px-5 sm:px-8">
          <div className="h-14 flex items-center justify-between">
            <button onClick={onEnterTerminal} className="flex items-center gap-2.5">
              <MountAlgoLogo size="sm" showGlow={false} />
              <Wordmark className="text-[16px]" />
            </button>

            <nav className="hidden md:flex items-center gap-7">
              {navLinks.map((l) => (
                <a
                  key={l.label}
                  href={l.href}
                  className="text-[13px] text-zinc-400 transition-colors hover:text-white"
                >
                  {l.label}
                </a>
              ))}
            </nav>

            <div className="flex items-center gap-2">
              <button
                onClick={onEnterTerminal}
                className="hidden sm:inline-flex h-9 items-center px-3 rounded-md text-[13px] text-zinc-300 transition-colors hover:text-white"
              >
                Log in
              </button>
              <PrimaryButton
                onClick={onEnterTerminal}
                accent={accent}
                counter={counterHex}
                pale={paleHex}
                surface={pageBg}
              >
                Open terminal
              </PrimaryButton>
              <button
                onClick={() => setMenuOpen((v) => !v)}
                className="md:hidden inline-flex h-9 w-9 items-center justify-center rounded-md border landing-hairline text-zinc-300"
                aria-label="Menu"
              >
                <span className="text-base leading-none">≡</span>
              </button>
            </div>
          </div>

          {menuOpen && (
            <div className="md:hidden border-t landing-hairline py-2">
              {navLinks.map((l) => (
                <a
                  key={l.label}
                  href={l.href}
                  onClick={() => setMenuOpen(false)}
                  className="block px-1 py-2 text-[13px] text-zinc-400 hover:text-white"
                >
                  {l.label}
                </a>
              ))}
            </div>
          )}
        </div>
      </header>

      {/* ─── hero ─── */}
      <section className="relative overflow-hidden">
        <div className="relative mx-auto max-w-6xl px-5 sm:px-8 pt-16 sm:pt-24 pb-14 sm:pb-20">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 h-7 px-2.5 rounded-full border landing-hairline mb-7">
              <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: accent }} />
              <span className="text-[11px] tracking-wide text-zinc-400">
                Professional trading terminal
              </span>
            </div>

            <h1 className="text-[34px] leading-[1.08] sm:text-5xl md:text-6xl font-semibold mb-5">
              Read inside every candle.
            </h1>

            <p className="text-[15px] sm:text-base leading-relaxed text-zinc-400 max-w-xl mb-8">
              MountAlgo Terminal brings charting, footprint orderflow, liquidity heatmaps and
              execution into one workspace — built for traders who work off structure and volume,
              not indicators alone.
            </p>

            <div className="flex flex-wrap items-center gap-2.5">
              <PrimaryButton
                onClick={onEnterTerminal}
                accent={accent}
                counter={counterHex}
                pale={paleHex}
                surface={pageBg}
              >
                Launch terminal
              </PrimaryButton>
              <GhostButton onClick={onEnterTerminal}>View demo</GhostButton>
            </div>

            <p className="mt-5 text-[12px] text-zinc-500">
              Web terminal · no install · demo data included
            </p>
          </div>

          {/* stat row */}
          <div className="mt-14 grid grid-cols-2 sm:grid-cols-4 border-t landing-hairline">
            {heroStats.map((s, i) => (
              <div
                key={s.label}
                className={`py-5 ${i > 0 ? 'sm:border-l landing-hairline' : ''} ${i % 2 === 1 ? 'border-l landing-hairline sm:border-l' : ''}`}
              >
                <div className="px-0 sm:px-5">
                  <div className="text-[22px] sm:text-[26px] font-semibold tabular-nums">{s.value}</div>
                  <div className="mt-1 text-[12px] text-zinc-500">{s.label}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── chart preview ─── */}
      <section id="platform" className="border-t landing-hairline">
        <div className="mx-auto max-w-6xl px-5 sm:px-8 py-14 sm:py-20">
          <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-7">
            <div>
              <Kicker>Workspace</Kicker>
              <h2 className="mt-3 text-2xl sm:text-3xl font-semibold">One workspace. Every tool.</h2>
            </div>
            <p className="text-[13px] text-zinc-400 max-w-sm">
              Split charts, synced by symbol and timeframe, with volume profile and orderflow
              overlays on the same canvas.
            </p>
          </div>

          <div className="rounded-lg border landing-hairline overflow-hidden">
            <div className="flex items-center justify-between h-10 px-3 border-b landing-hairline">
              <div className="flex items-center gap-2">
                <span className="text-[12px] font-medium">BTC/USDT</span>
                <span className="text-[11px] text-zinc-500">Binance · 1m</span>
              </div>
              <div className="flex items-center gap-3 text-[11px] text-zinc-500">
                <span className="hidden sm:inline">Volume profile · Footprint · CVD</span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: accent }} />
                  Demo
                </span>
              </div>
            </div>
            <div className="relative h-[260px] sm:h-[340px] bg-black/25">
              <ChartPreview />
            </div>
          </div>

          <div className="mt-10 grid grid-cols-2 sm:grid-cols-4 gap-px" style={{ backgroundColor: 'rgba(255,255,255,0.09)' }}>
            {platformStats.map((s) => (
              <div key={s.label} className="p-4 sm:p-5" style={{ backgroundColor: `${pageBg}57` }}>
                <div className="text-[18px] font-semibold tabular-nums">{s.value}</div>
                <div className="mt-1 text-[12px] text-zinc-500">{s.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── features ─── */}
      <section id="charts" className="border-t landing-hairline">
        <div className="mx-auto max-w-6xl px-5 sm:px-8 py-14 sm:py-20">
          <Kicker>Features</Kicker>
          <h2 className="mt-3 text-2xl sm:text-3xl font-semibold max-w-xl">
            Charting and orderflow in one place.
          </h2>
          <p className="mt-3 text-[13px] sm:text-sm text-zinc-400 max-w-xl">
            Every panel is part of the same terminal: move a level on the chart and it is
            available to the risk tools, the journal and the execution bar.
          </p>

          <div className="mt-9 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 border-t border-l landing-hairline">
            {features.map((f) => (
              <div
                key={f.title}
                className="group p-5 sm:p-6 border-b border-r landing-hairline transition-colors hover:bg-white/[0.02]"
              >
                <f.icon size={16} className="text-zinc-400 transition-colors group-hover:text-white" />
                <h3 className="mt-4 text-[14px] font-medium">{f.title}</h3>
                <p className="mt-1.5 text-[12.5px] leading-relaxed text-zinc-500">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── orderflow / execution split ─── */}
      <section id="orderflow" className="border-t landing-hairline">
        <div className="mx-auto max-w-6xl px-5 sm:px-8 py-14 sm:py-20 grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-16">
          <div>
            <Kicker color={accent}>Orderflow</Kicker>
            <h2 className="mt-3 text-2xl sm:text-3xl font-semibold">Built from executed trades.</h2>
            <p className="mt-3 text-[13px] sm:text-sm text-zinc-400">
              Footprints, volume profiles, delta and the DOM ladder all read from the same trade
              stream, so the chart and the ladder never disagree.
            </p>
            <ul className="mt-6 space-y-3">
              {['Row-level volume profile with value area', 'Bid/ask footprint per price level', 'Cumulative delta and divergence marks'].map((t) => (
                <li key={t} className="flex items-start gap-2.5 text-[13px] text-zinc-300">
                  <Crosshair size={13} className="mt-0.5 shrink-0" style={{ color: accent }} />
                  {t}
                </li>
              ))}
            </ul>
          </div>

          <div id="execution">
            <Kicker color={accent}>Execution</Kicker>
            <h2 className="mt-3 text-2xl sm:text-3xl font-semibold">Trade from the chart.</h2>
            <p className="mt-3 text-[13px] sm:text-sm text-zinc-400">
              Place, size and protect orders without leaving the workspace. Brackets and
              break-even rules are attached to the position, not to the click.
            </p>
            <ul className="mt-6 space-y-3">
              {['Drag-and-drop order brackets', 'Position sizing from account risk', 'Journal with every fill recorded'].map((t) => (
                <li key={t} className="flex items-start gap-2.5 text-[13px] text-zinc-300">
                  <Globe2 size={13} className="mt-0.5 shrink-0" style={{ color: accent }} />
                  {t}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* ─── CTA ─── */}
      <section className="border-t landing-hairline">
        <div className="mx-auto max-w-6xl px-5 sm:px-8 py-14 sm:py-20 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-6">
          <div>
            <h2 className="text-2xl sm:text-3xl font-semibold">Open the terminal.</h2>
            <p className="mt-2 text-[13px] text-zinc-400">
              No account required. Demo market data loads with the workspace.
            </p>
          </div>
          <PrimaryButton
            onClick={onEnterTerminal}
            accent={accent}
            counter={counterHex}
            pale={paleHex}
            surface={pageBg}
          >
            Launch terminal
          </PrimaryButton>
        </div>
      </section>

      {/* ─── footer ─── */}
      <footer className="border-t landing-hairline">
        <div className="mx-auto max-w-6xl px-5 sm:px-8 py-10">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-8">
            <div className="col-span-2 sm:col-span-1">
              <div className="flex items-center gap-2.5">
                <MountAlgoLogo size="sm" showGlow={false} />
                <Wordmark className="text-[15px]" />
              </div>
              <p className="mt-3 text-[12px] text-zinc-500 max-w-[190px]">
                Trading terminal for structural and orderflow traders.
              </p>
            </div>
            {footerGroups.map((g) => (
              <div key={g.title}>
                <div className="text-[12px] font-medium text-white">{g.title}</div>
                <ul className="mt-3 space-y-2">
                  {g.links.map((l) => (
                    <li key={l}>
                      <span className="text-[12px] text-zinc-500">{l}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          <div className="mt-10 pt-5 border-t landing-hairline flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
            <span className="text-[11.5px] text-zinc-500">
              © {new Date().getFullYear()} MountAlgo. All rights reserved.
            </span>
            <span className="text-[11.5px] text-zinc-500">
              Trading involves risk. Simulated results are not indicative of future performance.
            </span>
          </div>
        </div>
      </footer>
      </div>
    </div>
  );
}
