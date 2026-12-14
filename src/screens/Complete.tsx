import { useMemo } from 'react';
import { useData } from '../lib/store';
import { SLOTS, filledCount } from '../lib/db';
import { go } from '../lib/router';
import { CheckCircle, Ornament, PrayerButtons } from '../components/ui';

export default function Complete() {
  const { day, today, closeDay } = useData();
  const complete = filledCount(day) === SLOTS;
  const petals = useMemo(
    () => Array.from({ length: 14 }, (_, i) => ({
      left: `${5 + ((i * 37) % 90)}%`,
      size: 8 + ((i * 7) % 10),
      dur: `${9 + (i % 5) * 1.6}s`,
      delay: `${(i * 0.9) % 8}s`,
      dx: `${((i % 2 ? 1 : -1) * (20 + ((i * 13) % 60)))}px`,
      color: i % 3 === 0 ? 'var(--color-sage-200)' : i % 3 === 1 ? 'var(--color-gold-300)' : 'var(--color-sand-200)',
    })),
    [],
  );

  return (
    <div className="relative min-h-dvh overflow-hidden">
      {/* gentle light & bloom */}
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <div className="rays absolute left-1/2 top-[22%] h-[640px] w-[640px] -translate-x-1/2 -translate-y-1/2" />
        <div className="bloom absolute left-1/2 top-[22%] h-[420px] w-[420px] -translate-x-1/2 -translate-y-1/2 rounded-full"
          style={{ background: 'radial-gradient(circle, rgb(255 246 220 / 0.95), rgb(226 207 156 / 0.35) 45%, transparent 70%)' }} />
        <div className="absolute inset-x-0 bottom-0 h-full">
          {petals.map((p, i) => (
            <span key={i} className="petal" style={{
              left: p.left, bottom: '-20px', width: p.size, height: p.size, background: p.color,
              ['--dur' as string]: p.dur, ['--delay' as string]: p.delay, ['--dx' as string]: p.dx,
            }} />
          ))}
        </div>
      </div>

      <main className="relative mx-auto flex min-h-dvh max-w-xl flex-col px-6 pb-10 pt-[max(env(safe-area-inset-top),40px)] text-center">
        <div className="mt-10 grid grid-cols-5 justify-items-center gap-3 self-center">
          {Array.from({ length: SLOTS }, (_, i) => (
            <div key={i} style={{ animationDelay: `${300 + i * 110}ms` }} className="pop">
              <CheckCircle size={40} filled={!!day.items[i]} />
            </div>
          ))}
        </div>

        <h1 className="animate-fade-up mt-10 font-serif text-[34px] font-medium leading-tight text-ink [animation-delay:1.3s]">
          {complete ? <>עשר תודות.<br />עשר מתנות של התבוננות.</> : <>עוד קצת…</>}
        </h1>
        <Ornament className="animate-fade-up mt-6 [animation-delay:1.5s]" />
        <p className="animate-fade-up mx-auto mt-6 max-w-sm font-serif text-[20px] leading-relaxed text-ink-soft [animation-delay:1.7s]">
          {complete
            ? 'עצרנו היום לראות את הטוב. יהי רצון שתמיד נזכה לראות את חסדיו.'
            : `נשמרו ${filledCount(day)} מתוך 10 תודות. אפשר להמשיך בכל רגע.`}
        </p>

        <div className="animate-fade-up mt-10 flex flex-col items-center gap-3 [animation-delay:1.9s]">
          <button className="btn-primary w-full max-w-xs" onClick={() => go('day/' + today)}>צפייה בתודות שלי</button>
          <button className="btn-ghost w-full max-w-xs" onClick={async () => { await closeDay(); go('', true); }}>סיימתי להיום</button>
        </div>

        <div className="animate-fade-up mt-auto pt-12 [animation-delay:2.1s]">
          <p className="mb-3 text-[13px] text-ink-faint">לסיום, אפשר לומר:</p>
          <PrayerButtons compact />
        </div>
      </main>
    </div>
  );
}
