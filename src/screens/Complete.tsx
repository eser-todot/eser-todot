import { useEffect } from 'react';
import { useData } from '../lib/store';
import { SLOTS, filledCount } from '../lib/db';
import { go } from '../lib/router';
import { Ornament } from '../components/ui';

/** Completion: the circle closes, ten golden points settle, then words. No confetti, no scores. */
function ClosingCircle() {
  const r = 46;
  const C = 2 * Math.PI * r;
  return (
    <div className="relative grid h-64 w-64 place-items-center" aria-hidden>
      <div className="light-orb breathe absolute inset-[10%] rounded-full animate-fade [animation-duration:1600ms]" />
      <svg viewBox="0 0 104 104" className="absolute inset-0" style={{ transform: 'rotate(-90deg) scaleY(-1)' }}>
        <circle cx="52" cy="52" r={r} fill="none" stroke="var(--color-gold)" strokeWidth="0.6" strokeLinecap="round"
          className="draw" style={{ ['--len' as string]: C, animationDuration: '1600ms' }} />
        {Array.from({ length: SLOTS }, (_, i) => {
          const a = (i / SLOTS) * 2 * Math.PI;
          return (
            <circle key={i} cx={52 + r * Math.cos(a)} cy={52 + r * Math.sin(a)} r="1.9" fill="var(--color-gold)"
              className="dot-in" style={{ ['--delay' as string]: `${200 + i * 140}ms` }} />
          );
        })}
      </svg>
      <svg viewBox="0 0 56 56" width="64" height="64" className="relative">
        <path d="M17 29l7.5 7.5L40 21" fill="none" stroke="var(--color-olive)" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"
          className="draw" style={{ ['--len' as string]: 34, ['--delay' as string]: '1750ms' }} />
      </svg>
    </div>
  );
}

export default function Complete() {
  const { day, closeDay } = useData();
  const complete = filledCount(day) === SLOTS;

  useEffect(() => {
    if (complete && !day.closedAt) closeDay();
  }, [complete, day.closedAt, closeDay]);

  if (!complete) {
    return (
      <div className="grid min-h-dvh place-items-center px-8 text-center">
        <div>
          <p className="text-heading font-light">נשמרו {filledCount(day)} מתוך 10 תודות.</p>
          <button className="btn-primary mt-8" onClick={() => go('flow/', true)}>ממשיכים להודות</button>
        </div>
      </div>
    );
  }

  return (
    <div className="pt-safe pb-safe flex min-h-dvh flex-col items-center bg-ivory px-6 text-center">
      <div className="mt-10"><ClosingCircle /></div>

      <h1 className="animate-rise mt-6 text-display font-light tracking-tight text-charcoal [animation-delay:2000ms]">
        עשרת התודות שלך להיום
      </h1>
      <Ornament className="animate-fade mt-5 [animation-delay:2200ms]" />
      <p className="animate-rise mt-5 max-w-[18rem] font-serif text-body-lg text-muted [animation-delay:2300ms]">
        עצרת לרגע. ראית את הטוב. נתת לו מקום.
      </p>

      <div className="animate-rise mt-12 grid w-full max-w-[20rem] gap-3 pb-10 [animation-delay:2600ms]">
        <button className="btn-primary" onClick={() => go('prayer/mizmor', true)}>לעבור למזמור לתודה</button>
        <button className="btn-secondary min-h-14" onClick={() => go('prayer/nishmat', true)}>לקרוא נשמת כל חי</button>
        <button className="btn-text justify-center" onClick={() => go('day/' + day.date, true)}>להישאר עם הרגע</button>
      </div>
    </div>
  );
}
