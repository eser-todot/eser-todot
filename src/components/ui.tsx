import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { IconBook, IconCandle, IconCheck, IconChevronLeft, IconHome, IconPause, IconPlay, IconScroll, IconSettings, IconArrowRight } from './icons';
import { go } from '../lib/router';
import { getAudio } from '../lib/db';
import { formatDuration } from '../lib/date';

/* ---------- Check marks & progress ---------- */

export function CheckCircle({ size = 28, animate = false, filled = true }: { size?: number; animate?: boolean; filled?: boolean }) {
  return (
    <span
      className={`inline-grid place-items-center rounded-full ${filled ? 'bg-gradient-to-br from-sage-400 to-sage-600 text-white shadow-[0_4px_14px_-4px_rgb(91_116_87/0.6)]' : 'bg-sand-100 text-sand-300 ring-1 ring-sand-200'} ${animate ? 'pop' : ''}`}
      style={{ width: size, height: size }}
    >
      <svg viewBox="0 0 24 24" width={size * 0.58} height={size * 0.58} fill="none" stroke="currentColor" strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round">
        <path d="M5 12.5l4.2 4.2L19 7" className={animate ? 'check-path' : ''} />
      </svg>
    </span>
  );
}

export function ProgressDots({
  filled, current, onSelect, size = 'md',
}: { filled: boolean[]; current?: number; onSelect?: (i: number) => void; size?: 'sm' | 'md' }) {
  const d = size === 'sm' ? 22 : 30;
  return (
    <div className={size === 'md' ? 'mx-auto grid w-fit grid-cols-5 gap-2.5' : 'flex flex-wrap items-center justify-center gap-2'} role="list" aria-label="התקדמות התודות">
      {filled.map((f, i) => {
        const isCur = current === i;
        const inner = f ? (
          <CheckCircle size={d} />
        ) : (
          <span
            className={`grid place-items-center rounded-full text-[11px] font-semibold transition ${isCur ? 'bg-gold-300/40 text-gold-600 ring-2 ring-gold-400' : 'bg-paper text-ink-faint ring-1 ring-sand-300/80'}`}
            style={{ width: d, height: d }}
          >
            {i + 1}
          </span>
        );
        return onSelect ? (
          <button key={i} role="listitem" onClick={() => onSelect(i)} aria-label={`הודיה ${i + 1}${f ? ' (נשמרה)' : ''}`}
            className={`rounded-full transition ${isCur && f ? 'ring-2 ring-gold-400 ring-offset-2 ring-offset-paper' : ''}`}>
            {inner}
          </button>
        ) : (
          <span key={i} role="listitem" aria-label={`הודיה ${i + 1}${f ? ' הושלמה' : ''}`}>{inner}</span>
        );
      })}
    </div>
  );
}

/* ---------- Layout ---------- */

export function TopBar({ title, onBack, right }: { title?: ReactNode; onBack?: () => void; right?: ReactNode }) {
  return (
    <header className="safe-top sticky top-0 z-20 bg-cream/80 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-xl items-center gap-2 px-4">
        {onBack && (
          <button onClick={onBack} className="-me-1 grid h-10 w-10 place-items-center rounded-full text-ink-soft hover:bg-sand-100" aria-label="חזרה">
            <IconArrowRight />
          </button>
        )}
        <div className="flex-1 truncate font-serif text-lg text-ink">{title}</div>
        {right}
      </div>
    </header>
  );
}

export function BottomNav({ active }: { active: 'home' | 'journal' | 'settings' }) {
  const items = [
    { id: 'home', label: 'בית', icon: IconHome, path: '' },
    { id: 'journal', label: 'יומן התודות', icon: IconBook, path: 'journal' },
    { id: 'settings', label: 'הגדרות', icon: IconSettings, path: 'settings' },
  ] as const;
  return (
    <nav className="safe-bottom fixed inset-x-0 bottom-0 z-30 border-t border-sand-200/70 bg-paper/90 backdrop-blur-md">
      <div className="mx-auto grid max-w-xl grid-cols-3">
        {items.map((it) => {
          const on = it.id === active;
          return (
            <button key={it.id} onClick={() => go(it.path, true)} aria-current={on ? 'page' : undefined}
              className={`flex flex-col items-center gap-0.5 py-2.5 text-[12px] font-semibold transition ${on ? 'text-gold-600' : 'text-ink-faint'}`}>
              <span className={`grid h-8 w-14 place-items-center rounded-full transition ${on ? 'bg-gold-300/30' : ''}`}><it.icon size={21} /></span>
              {it.label}
            </button>
          );
        })}
      </div>
    </nav>
  );
}

export function PrayerButtons({ compact = false }: { compact?: boolean }) {
  const btn = 'group card flex items-center gap-3 px-4 py-4 text-start transition active:scale-[0.98] hover:shadow-lift';
  return (
    <div className="grid grid-cols-2 gap-3">
      <button className={btn} onClick={() => go('prayer/mizmor')}>
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-gold-300/30 text-gold-600"><IconScroll /></span>
        <span className="min-w-0">
          <span className="block font-serif text-[17px] leading-tight text-ink">מזמור לתודה</span>
          {!compact && <span className="block text-[12.5px] text-ink-faint">תהילים ק׳</span>}
        </span>
      </button>
      <button className={btn} onClick={() => go('prayer/nishmat')}>
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-sage-100 text-sage-600"><IconCandle /></span>
        <span className="min-w-0">
          <span className="block font-serif text-[17px] leading-tight text-ink">נשמת כל חי</span>
          {!compact && <span className="block text-[12.5px] text-ink-faint">תפילת הודיה</span>}
        </span>
      </button>
    </div>
  );
}

export function Ornament({ className = '' }: { className?: string }) {
  return (
    <div className={`flex items-center justify-center gap-3 ${className}`} aria-hidden>
      <span className="ornament w-16" />
      <svg width="14" height="14" viewBox="0 0 24 24" className="text-gold-400"><path fill="currentColor" d="M12 2c.8 5.2 3.5 7.9 8.7 8.7v.6C15.5 12.1 12.8 14.8 12 20h-.1c-.8-5.2-3.5-7.9-8.7-8.7v-.6C8.4 9.9 11.1 7.2 11.9 2z" /></svg>
      <span className="ornament w-16" />
    </div>
  );
}

export function ListLink({ children, onClick }: { children: ReactNode; onClick: () => void }) {
  return (
    <button onClick={onClick} className="flex w-full items-center justify-between gap-3 py-1 text-start">
      <span className="min-w-0 flex-1">{children}</span>
      <IconChevronLeft size={18} className="shrink-0 text-ink-faint" />
    </button>
  );
}

/* ---------- Audio playback ---------- */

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
        if (!rec) setMissing(true);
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

export function AudioPlayer({ audioId, blob, durationMs, tone = 'sand' }: { audioId?: string; blob?: Blob | null; durationMs: number; tone?: 'sand' | 'paper' }) {
  const { url, missing } = useAudioUrl(audioId, blob);
  const ref = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [t, setT] = useState(0);
  const total = durationMs / 1000;

  const toggle = useCallback(() => {
    const a = ref.current;
    if (!a) return;
    if (a.paused) {
      document.querySelectorAll('audio').forEach((o) => o !== a && o.pause());
      a.play().catch(() => {});
    } else a.pause();
  }, []);

  if (missing) return <div className="text-sm text-ink-faint">ההקלטה אינה זמינה במכשיר זה.</div>;
  const pct = total ? Math.min(100, (t / total) * 100) : 0;
  return (
    <div className={`flex items-center gap-3 rounded-2xl px-3 py-2.5 ${tone === 'sand' ? 'bg-sand-100/80' : 'bg-paper ring-1 ring-sand-200'}`}>
      <button onClick={toggle} disabled={!url} aria-label={playing ? 'השהיה' : 'האזנה'}
        className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-sage-600 text-white shadow-soft transition active:scale-95 disabled:opacity-40">
        {playing ? <IconPause size={18} /> : <IconPlay size={18} />}
      </button>
      <div className="flex-1">
        <div
          className="relative h-1.5 cursor-pointer rounded-full bg-sand-200"
          onClick={(e) => {
            const a = ref.current;
            if (!a || !total) return;
            const r = e.currentTarget.getBoundingClientRect();
            a.currentTime = ((r.right - e.clientX) / r.width) * total;
          }}
        >
          <div className="absolute inset-y-0 right-0 rounded-full bg-gradient-to-l from-sage-400 to-sage-600" style={{ width: `${pct}%` }} />
        </div>
      </div>
      <span className="w-11 shrink-0 text-center text-sm tabular-nums text-ink-soft">{formatDuration((playing || t ? t : total) * 1000)}</span>
      {url && (
        <audio ref={ref} src={url} preload="metadata"
          onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)}
          onEnded={() => { setPlaying(false); setT(0); }}
          onTimeUpdate={(e) => setT(e.currentTarget.currentTime)} />
      )}
    </div>
  );
}

/* ---------- Toast ---------- */

const ToastCtx = createContext<(msg: string) => void>(() => {});
export const useToast = () => useContext(ToastCtx);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [msg, setMsg] = useState<string | null>(null);
  const timer = useRef<number | undefined>(undefined);
  const show = useCallback((m: string) => {
    setMsg(m);
    clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setMsg(null), 2600);
  }, []);
  return (
    <ToastCtx.Provider value={show}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 bottom-24 z-50 flex justify-center px-6" aria-live="polite">
        {msg && (
          <div key={msg + Date.now()} className="animate-fade-up flex items-center gap-2 rounded-full bg-ink/90 px-5 py-3 text-sm font-semibold text-white shadow-lift">
            <IconCheck size={18} className="text-gold-300" /> {msg}
          </div>
        )}
      </div>
    </ToastCtx.Provider>
  );
}

export function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button role="switch" aria-checked={checked} aria-label={label} onClick={() => onChange(!checked)}
      className={`relative h-8 w-14 shrink-0 rounded-full transition ${checked ? 'bg-sage-500' : 'bg-sand-300'}`}>
      <span className={`absolute top-1 h-6 w-6 rounded-full bg-white shadow transition-all ${checked ? 'start-7' : 'start-1'}`} />
    </button>
  );
}
