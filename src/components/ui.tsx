import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { IconBack, IconCheck, IconHome, IconJournal, IconPause, IconPlay, IconPrayer, IconSettings } from './icons';
import { go } from '../lib/router';
import { getAudio, SLOTS } from '../lib/db';
import { formatDuration } from '../lib/date';

export const two = (n: number) => String(n).padStart(2, '0');

/* =====================  Brand  ===================== */

export function Wordmark({ size = 'md' }: { size?: 'md' | 'lg' }) {
  return (
    <div className="flex flex-col items-center">
      <span className={`font-sans font-light tracking-tight text-charcoal ${size === 'lg' ? 'text-[2rem]' : 'text-[1.375rem]'}`}>
        עשר תודות לה׳
      </span>
      <span className="mt-1 text-micro text-muted">עוצרים. מתבוננים. מודים.</span>
    </div>
  );
}

/** Small ornamental divider: hairline – point – hairline */
export function Ornament({ className = '' }: { className?: string }) {
  return (
    <div className={`flex items-center justify-center gap-3 ${className}`} aria-hidden>
      <span className="h-px w-10 bg-gold/50" />
      <span className="h-1 w-1 rotate-45 bg-gold" />
      <span className="h-px w-10 bg-gold/50" />
    </div>
  );
}

/* =====================  Progress  ===================== */

/**
 * The signature element: a soft orb of light ringed by ten points.
 * Each saved gratitude lights one point; the gold arc traces the progress.
 */
export function LightRing({ filled, size = 248, animateFrom = 0 }: { filled: boolean[]; size?: number; animateFrom?: number }) {
  const count = filled.filter(Boolean).length;
  const r = 44;
  const C = 2 * Math.PI * r;
  return (
    <div className="relative grid place-items-center" style={{ width: size, height: size }} role="img" aria-label={`${count} מתוך ${SLOTS} תודות`}>
      <div className="light-orb breathe absolute inset-[14%] rounded-full" />
      <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full" style={{ transform: 'rotate(-90deg) scaleY(-1)' }}>
        <circle cx="50" cy="50" r={r} fill="none" stroke="var(--color-gold-soft)" strokeWidth="0.35" opacity="0.8" />
        <circle
          cx="50" cy="50" r={r} fill="none" stroke="var(--color-gold)" strokeWidth="0.7" strokeLinecap="round"
          strokeDasharray={C} strokeDashoffset={C * (1 - count / SLOTS)}
          style={{ transition: 'stroke-dashoffset 900ms var(--ease-calm)' }}
        />
        {filled.map((f, i) => {
          const a = (i / SLOTS) * 2 * Math.PI;
          const x = 50 + r * Math.cos(a);
          const y = 50 + r * Math.sin(a);
          return (
            <g key={i}>
              <circle cx={x} cy={y} r="2.3" fill="var(--color-ivory)" />
              <circle cx={x} cy={y} r={f ? 1.7 : 1.1}
                fill={f ? 'var(--color-gold)' : 'var(--color-ivory)'}
                stroke={f ? 'none' : 'var(--color-gold-soft)'} strokeWidth="0.45"
                className={f && i >= animateFrom ? 'dot-in' : ''}
                style={{ ['--delay' as string]: `${(i - animateFrom) * 90}ms` }} />
            </g>
          );
        })}
      </svg>
      <div className="relative text-center">
        <div className="font-sans text-[2.75rem] font-light leading-none tabular-nums text-charcoal">{count}</div>
        <div className="mt-1.5 text-micro text-muted">מתוך {SLOTS}</div>
      </div>
    </div>
  );
}

/** Ten-segment golden line. Segments are tappable to jump between gratitudes. */
export function StepLine({ filled, current, onSelect }: { filled: boolean[]; current: number; onSelect?: (i: number) => void }) {
  return (
    <div className="flex gap-1.5" role="group" aria-label="מעבר בין ההודיות">
      {filled.map((f, i) => (
        <button key={i} aria-current={i === current ? 'step' : undefined} aria-label={`הודיה ${i + 1}${f ? ', נשמרה' : ', עוד לא נכתבה'}${i === current ? ', ההודיה הנוכחית' : ''}`}
          onClick={() => onSelect?.(i)} className="group flex h-6 flex-1 items-center">
          <span className={`h-[3px] w-full rounded-full transition-all duration-500 ${
            i === current ? 'h-[4px] bg-olive' : f ? 'bg-gold' : 'bg-line group-hover:bg-gold-soft'}`} />
        </button>
      ))}
    </div>
  );
}

/** Ten quiet marks for lists/journal: filled = gold point, empty = ring. */
export function TenMarks({ filled, size = 6 }: { filled: boolean[]; size?: number }) {
  return (
    <span className="inline-flex items-center gap-[3px]" aria-hidden>
      {filled.map((f, i) => (
        <span key={i} className={`rounded-full ${f ? 'bg-gold' : 'border border-gold-soft'}`} style={{ width: size, height: size }} />
      ))}
    </span>
  );
}

/** Animated golden check inside a hairline circle. */
export function GoldCheck({ size = 56, animate = true, delay = 0 }: { size?: number; animate?: boolean; delay?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 56 56" aria-hidden>
      <circle cx="28" cy="28" r="26.5" fill="none" stroke="var(--color-gold)" strokeWidth="1"
        className={animate ? 'draw' : ''} style={{ ['--len' as string]: 167, ['--delay' as string]: `${delay}ms` }} />
      <path d="M18.5 28.5l6.5 6.5 13-14" fill="none" stroke="var(--color-gold)" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"
        className={animate ? 'draw' : ''} style={{ ['--len' as string]: 30, ['--delay' as string]: `${delay + 260}ms` }} />
    </svg>
  );
}

/* =====================  Layout  ===================== */

export function TopBar({ onBack, title, end, transparent }: { onBack?: () => void; title?: ReactNode; end?: ReactNode; transparent?: boolean }) {
  return (
    <header className={`pt-safe sticky top-0 z-20 ${transparent ? '' : 'bg-ivory/92'}`}>
      <div className="mx-auto flex h-14 max-w-xl items-center gap-1 px-3">
        {onBack ? <button onClick={onBack} className="icon-btn" aria-label="חזרה"><IconBack /></button> : <span className="w-11" />}
        <div className="flex-1 truncate text-center text-caption font-medium text-muted">{title}</div>
        <div className="flex min-w-11 justify-end">{end}</div>
      </div>
    </header>
  );
}

export type Tab = 'home' | 'journal' | 'prayers' | 'settings';
const TABS: { id: Tab; label: string; icon: typeof IconHome; path: string }[] = [
  { id: 'home', label: 'בית', icon: IconHome, path: '' },
  { id: 'journal', label: 'יומן', icon: IconJournal, path: 'journal' },
  { id: 'prayers', label: 'תפילות', icon: IconPrayer, path: 'prayers' },
  { id: 'settings', label: 'הגדרות', icon: IconSettings, path: 'settings' },
];

export function TabBar({ active }: { active: Tab }) {
  return (
    <nav className="pb-safe fixed inset-x-0 bottom-0 z-30 border-t border-line/80 bg-ivory/95" aria-label="ניווט ראשי">
      <div className="mx-auto grid h-16 max-w-xl grid-cols-4 px-2">
        {TABS.map((t) => {
          const on = t.id === active;
          return (
            <button key={t.id} onClick={() => !on && go(t.path, true)} aria-current={on ? 'page' : undefined}
              className={`relative flex flex-col items-center justify-center gap-1 text-[0.72rem] transition-colors ${on ? 'font-medium text-olive' : 'text-muted'}`}>
              <t.icon size={22} strokeWidth={on ? 1.7 : 1.4} />
              {t.label}
              <span className={`absolute top-0 h-[2px] w-6 rounded-full bg-gold transition-opacity ${on ? 'opacity-100' : 'opacity-0'}`} />
            </button>
          );
        })}
      </div>
    </nav>
  );
}

export function Page({ children, tab, className = '' }: { children: ReactNode; tab?: Tab; className?: string }) {
  return (
    <div className={`animate-fade min-h-dvh ${tab ? 'pb-28' : 'pb-10'}`}>
      <main className={`mx-auto max-w-xl px-6 ${className}`}>{children}</main>
      {tab && <TabBar active={tab} />}
    </div>
  );
}

export function PageTitle({ title, subtitle }: { title: string; subtitle?: ReactNode }) {
  return (
    <header className="pt-safe pb-2 pt-10">
      <h1 className="text-title font-light tracking-tight text-charcoal">{title}</h1>
      {subtitle && <p className="mt-2 text-caption text-muted">{subtitle}</p>}
    </header>
  );
}

export function SectionLabel({ children }: { children: ReactNode }) {
  return <h2 className="eyebrow mb-3 mt-10">{children}</h2>;
}

/* =====================  States  ===================== */

export function EmptyState({ title, body, action }: { title: string; body?: string; action?: ReactNode }) {
  return (
    <div className="animate-enter flex flex-col items-center px-4 py-16 text-center">
      <div className="light-orb mb-6 h-24 w-24 rounded-full" aria-hidden />
      <p className="text-heading font-light text-charcoal">{title}</p>
      {body && <p className="mt-2 max-w-xs text-caption text-muted">{body}</p>}
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}

export function ErrorState({ title = 'משהו השתבש', body, onRetry }: { title?: string; body: string; onRetry?: () => void }) {
  return (
    <div role="alert" className="flex min-h-dvh flex-col items-center justify-center px-8 text-center">
      <span className="mb-6 h-px w-12 bg-danger/50" />
      <p className="text-heading font-light text-charcoal">{title}</p>
      <p className="mt-3 max-w-sm text-caption text-muted">{body}</p>
      {onRetry && <button className="btn-outline mt-8" onClick={onRetry}>לנסות שוב</button>}
    </div>
  );
}

export function LoadingScreen() {
  return (
    <div className="grid min-h-dvh place-items-center" aria-busy="true" aria-label="טוען">
      <div className="flex flex-col items-center gap-8">
        <div className="light-orb breathe h-28 w-28 rounded-full" />
        <Wordmark />
      </div>
    </div>
  );
}

export function Skeleton({ className = '' }: { className?: string }) {
  return <div className={`skeleton rounded-sm ${className}`} aria-hidden />;
}

/* =====================  Controls  ===================== */

export function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button role="switch" aria-checked={checked} aria-label={label} onClick={() => onChange(!checked)}
      className={`relative h-[30px] w-[50px] shrink-0 rounded-full transition-colors duration-300 ${checked ? 'bg-olive' : 'bg-cream-deep'}`}>
      <span className={`absolute top-[3px] h-6 w-6 rounded-full bg-ivory shadow-[0_1px_3px_rgb(0_0_0/0.18)] transition-all duration-300 ${checked ? 'start-[23px]' : 'start-[3px]'}`} />
    </button>
  );
}

export function Segmented<T extends string>({ value, options, onChange, disabled }: {
  value: T; options: { value: T; label: string; icon?: ReactNode }[]; onChange: (v: T) => void; disabled?: boolean;
}) {
  return (
    <div className="grid flex-1 grid-flow-col rounded-md bg-cream p-1" role="radiogroup">
      {options.map((o) => (
        <button key={o.value} role="radio" aria-checked={value === o.value} disabled={disabled}
          onClick={() => onChange(o.value)}
          className={`flex min-h-11 items-center justify-center gap-1.5 rounded-sm px-2.5 text-caption font-medium transition-all duration-200 ${
            value === o.value ? 'bg-ivory text-charcoal shadow-[0_1px_2px_rgb(41_43_39/0.08)]' : 'text-muted'}`}>
          {o.icon}{o.label}
        </button>
      ))}
    </div>
  );
}

/* =====================  Audio  ===================== */

export function useAudioUrl(audioId?: string, blob?: Blob | null) {
  const [url, setUrl] = useState<string | null>(null);
  const [missing, setMissing] = useState(false);
  useEffect(() => {
    let u: string | null = null;
    let alive = true;
    setMissing(false);
    (async () => {
      let b = blob ?? null;
      if (!b && audioId) {
        const rec = await getAudio(audioId).catch(() => undefined);
        b = rec?.blob ?? null;
        if (!rec && alive) setMissing(true);
      }
      if (b && alive) {
        u = URL.createObjectURL(b);
        setUrl(u);
      }
    })();
    return () => {
      alive = false;
      if (u) URL.revokeObjectURL(u);
      setUrl(null);
    };
  }, [audioId, blob]);
  return { url, missing };
}

/** Deterministic pseudo-waveform for a saved recording (visual only). */
function bars(seed: string, n: number) {
  let h = 2166136261;
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return Array.from({ length: n }, (_, i) => {
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    const r = ((h >>> 0) % 1000) / 1000;
    const env = Math.sin((i / (n - 1)) * Math.PI) * 0.55 + 0.45;
    return 0.18 + r * 0.82 * env;
  });
}

export function AudioPlayer({ audioId, blob, durationMs, seed }: { audioId?: string; blob?: Blob | null; durationMs: number; seed?: string }) {
  const { url, missing } = useAudioUrl(audioId, blob);
  const ref = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [t, setT] = useState(0);
  const total = durationMs / 1000;
  const shape = bars(seed ?? audioId ?? 'x', 36);

  const toggle = useCallback(() => {
    const a = ref.current;
    if (!a) return;
    if (a.paused) {
      document.querySelectorAll('audio').forEach((o) => o !== a && o.pause());
      a.play().catch(() => {});
    } else a.pause();
  }, []);

  if (missing) return <p className="text-caption text-muted">ההקלטה אינה זמינה במכשיר זה.</p>;
  const pct = total ? Math.min(1, t / total) : 0;
  return (
    <div className="flex items-center gap-3">
      <button onClick={toggle} disabled={!url} aria-label={playing ? 'השהיה' : 'השמעת ההקלטה'} aria-description={`אורך ההקלטה ${formatDuration(durationMs)}`}
        className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-olive text-ivory transition active:scale-95 disabled:opacity-40">
        {playing ? <IconPause size={18} /> : <IconPlay size={18} />}
      </button>
      <div className="flex h-9 flex-1 cursor-pointer items-center gap-[3px]" aria-hidden
        onClick={(e) => {
          const a = ref.current;
          if (!a || !total) return;
          const r = e.currentTarget.getBoundingClientRect();
          a.currentTime = ((r.right - e.clientX) / r.width) * total;
        }}>
        {shape.map((h, i) => (
          <span key={i} className={`flex-1 rounded-full transition-colors ${i / shape.length < pct ? 'bg-olive' : 'bg-gold-soft'}`}
            style={{ height: `${h * 100}%` }} />
        ))}
      </div>
      <span className="w-10 shrink-0 text-end text-micro tabular-nums text-muted">{formatDuration((playing || t ? t : total) * 1000)}</span>
      {url && (
        <audio ref={ref} src={url} preload="metadata"
          onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)}
          onEnded={() => { setPlaying(false); setT(0); }}
          onTimeUpdate={(e) => setT(e.currentTarget.currentTime)} />
      )}
    </div>
  );
}

/** Live waveform drawn from an AnalyserNode on a canvas (no React re-renders per frame). */
export function LiveWaveform({ analyser, active }: { analyser: React.RefObject<AnalyserNode | null>; active: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    const g = cv.getContext('2d')!;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    let raf = 0;
    const N = 40;
    const hist = new Array(N).fill(0.06);
    let last = 0;
    const draw = (ts: number) => {
      const w = cv.clientWidth, h = cv.clientHeight;
      if (cv.width !== w * dpr) { cv.width = w * dpr; cv.height = h * dpr; }
      if (ts - last > 70) {
        last = ts;
        const an = analyser.current;
        let v = 0.06;
        if (an && active) {
          const buf = new Uint8Array(an.fftSize);
          an.getByteTimeDomainData(buf);
          let sum = 0;
          for (const x of buf) sum += ((x - 128) / 128) ** 2;
          v = Math.max(0.08, Math.min(1, Math.pow(Math.sqrt(sum / buf.length) * 6, 0.7)));
        }
        hist.shift();
        hist.push(v);
      }
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, w, h);
      const gap = 4, bw = (w - gap * (N - 1)) / N;
      for (let i = 0; i < N; i++) {
        const bh = Math.max(4, hist[i] * h);
        // newest on the right-to-left reading start (RTL): draw from the right edge
        const x = w - (i + 1) * bw - i * gap;
        g.fillStyle = i > N - 8 ? '#454d3b' : '#b49a65';
        g.globalAlpha = 0.35 + (i / N) * 0.65;
        g.beginPath();
        g.roundRect(x, (h - bh) / 2, bw, bh, bw / 2);
        g.fill();
      }
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [analyser, active]);
  return <canvas ref={ref} className="h-14 w-full" aria-hidden />;
}

/* =====================  Feedback  ===================== */

const ToastCtx = createContext<(msg: string) => void>(() => {});
export const useToast = () => useContext(ToastCtx);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [msg, setMsg] = useState<{ text: string; id: number } | null>(null);
  const timer = useRef<number | undefined>(undefined);
  const show = useCallback((text: string) => {
    setMsg({ text, id: Date.now() });
    clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setMsg(null), 2600);
  }, []);
  return (
    <ToastCtx.Provider value={show}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 bottom-24 z-50 flex justify-center px-6" aria-live="polite">
        {msg && (
          <div key={msg.id} className="animate-enter flex items-center gap-2.5 rounded-md bg-charcoal px-5 py-3 text-caption text-ivory shadow-quiet">
            <IconCheck size={17} className="text-gold" /> {msg.text}
          </div>
        )}
      </div>
    </ToastCtx.Provider>
  );
}

/* Bottom sheet confirmations, in place of the browser's alert boxes */
interface SheetOpts { title: string; body?: string; confirm: string; cancel?: string; danger?: boolean }
const SheetCtx = createContext<(o: SheetOpts) => Promise<boolean>>(async () => false);
export const useConfirm = () => useContext(SheetCtx);

export function SheetProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<(SheetOpts & { resolve: (v: boolean) => void }) | null>(null);
  const ask = useCallback((o: SheetOpts) => new Promise<boolean>((resolve) => setState({ ...o, resolve })), []);
  const close = (v: boolean) => {
    state?.resolve(v);
    setState(null);
  };
  useEffect(() => {
    if (!state) return;
    const k = (e: KeyboardEvent) => e.key === 'Escape' && close(false);
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  });
  return (
    <SheetCtx.Provider value={ask}>
      {children}
      {state && (
        <div className="fixed inset-0 z-[60] flex items-end justify-center" role="dialog" aria-modal="true" aria-labelledby="sheet-title">
          <div className="animate-fade absolute inset-0 bg-charcoal/30" onClick={() => close(false)} />
          <div className="sheet-in pb-safe relative w-full max-w-xl rounded-t-xl bg-ivory px-6 pt-3">
            <div className="mx-auto mb-6 h-1 w-10 rounded-full bg-line" />
            <h2 id="sheet-title" className="text-heading font-normal text-charcoal">{state.title}</h2>
            {state.body && <p className="mt-2 text-caption text-muted">{state.body}</p>}
            <div className="mb-6 mt-7 grid gap-2">
              <button autoFocus className={state.danger ? 'btn bg-danger text-ivory' : 'btn-primary'} onClick={() => close(true)}>{state.confirm}</button>
              <button className="btn-text justify-center" onClick={() => close(false)}>{state.cancel ?? 'ביטול'}</button>
            </div>
          </div>
        </div>
      )}
    </SheetCtx.Provider>
  );
}
