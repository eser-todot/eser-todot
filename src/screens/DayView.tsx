import { useEffect, useState } from 'react';
import { useData } from '../lib/store';
import { type Day, SLOTS, filledCount, getDay } from '../lib/db';
import { go } from '../lib/router';
import { gregorianLong, hebrewDate } from '../lib/date';
import { AudioPlayer, EmptyState, Ornament, Skeleton, TenMarks, TopBar, two } from '../components/ui';
import { IconBack, IconForward, IconPen } from '../components/icons';

export default function DayView({ date }: { date: string }) {
  const { today, day: todayDay, days } = useData();
  const [day, setDay] = useState<Day | null | undefined>(undefined);

  useEffect(() => {
    if (date === today) setDay(todayDay);
    else getDay(date).then((d) => setDay(d ?? null), () => setDay(null));
  }, [date, today, todayDay]);

  const isToday = date === today;
  const n = filledCount(day);
  const idx = days.findIndex((d) => d.date === date);
  const newer = idx > 0 ? days[idx - 1].date : null;
  const older = idx >= 0 && idx < days.length - 1 ? days[idx + 1].date : null;

  return (
    <div className="animate-fade min-h-dvh pb-12">
      <TopBar onBack={() => go(isToday ? '' : 'journal', true)} title="יומן ההודיה" />
      <main className="mx-auto max-w-xl px-6">
        <header key={date} className="animate-enter pt-6 text-center">
          <p className="eyebrow">{hebrewDate(date)}</p>
          <h1 className="mt-2 text-title font-light tracking-tight text-charcoal">{isToday ? 'התודות של היום' : gregorianLong(date)}</h1>
          {isToday && <p className="mt-1 text-caption text-muted">{gregorianLong(date)}</p>}
          <div className="mt-5 flex items-center justify-center gap-3">
            <TenMarks filled={(day?.items ?? Array(SLOTS).fill(null)).map(Boolean)} size={7} />
            <span className="text-micro tabular-nums text-muted">{n === SLOTS ? 'עשר תודות' : `${n} / 10`}</span>
          </div>
          <Ornament className="mt-8" />
        </header>

        {day === undefined ? (
          <div className="mt-8 space-y-6">{[0, 1, 2].map((k) => <Skeleton key={k} className="h-14 w-full" />)}</div>
        ) : n === 0 ? (
          <EmptyState title="אין הודיות ביום הזה" />
        ) : (
          <ol className="mt-4">
            {day!.items.map((it, i) =>
              it ? (
                <li key={i} className="animate-enter border-b border-line py-6 last:border-b-0" style={{ animationDelay: `${i * 40}ms` }}>
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-micro tabular-nums text-gold-ink">{two(i + 1)}</span>
                    {isToday && (
                      <button onClick={() => go('flow/' + (i + 1))} className="btn-text -my-2 text-micro" aria-label={`עריכת הודיה ${i + 1}`}>
                        <IconPen size={15} /> עריכה
                      </button>
                    )}
                  </div>
                  {it.kind === 'text'
                    ? <p className="whitespace-pre-wrap font-serif text-[1.25rem] leading-[1.7] text-charcoal">{it.text}</p>
                    : <AudioPlayer audioId={it.audioId} durationMs={it.durationMs} />}
                </li>
              ) : null,
            )}
          </ol>
        )}

        {isToday && n < SLOTS && (
          <div className="mt-8 text-center">
            <button className="btn-primary" onClick={() => go('flow/')}>ממשיכים מאיפה שעצרנו</button>
          </div>
        )}

        {(newer || older) && (
          <nav className="mt-12 flex items-center justify-between border-t border-line pt-4" aria-label="מעבר בין ימים">
            <button className="btn-text" disabled={!newer} onClick={() => newer && go('day/' + newer, true)}><IconBack size={18} /> יום מאוחר יותר</button>
            <button className="btn-text" disabled={!older} onClick={() => older && go('day/' + older, true)}>יום קודם <IconForward size={18} /></button>
          </nav>
        )}
      </main>
    </div>
  );
}
