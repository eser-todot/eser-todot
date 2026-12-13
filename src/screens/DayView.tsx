import { useEffect, useState } from 'react';
import { useData } from '../lib/store';
import { type Day, SLOTS, filledCount, getDay } from '../lib/db';
import { go } from '../lib/router';
import { gregorianLong, hebrewDate } from '../lib/date';
import { AudioPlayer, CheckCircle, Ornament, TopBar } from '../components/ui';
import { IconArrowLeft, IconArrowRight, IconPen } from '../components/icons';

export default function DayView({ date }: { date: string }) {
  const { today, day: todayDay, days } = useData();
  const [day, setDay] = useState<Day | null | undefined>(undefined);

  useEffect(() => {
    if (date === today) setDay(todayDay);
    else getDay(date).then((d) => setDay(d ?? null));
  }, [date, today, todayDay]);

  const isToday = date === today;
  const n = filledCount(day);
  const idx = days.findIndex((d) => d.date === date);
  const newer = idx > 0 ? days[idx - 1].date : null;
  const older = idx >= 0 && idx < days.length - 1 ? days[idx + 1].date : null;

  return (
    <div className="pb-12">
      <TopBar onBack={() => go(isToday ? '' : 'journal', true)} title={isToday ? 'התודות של היום' : 'יומן התודות'} />
      <main className="mx-auto max-w-xl px-5">
        <header key={date} className="animate-fade-up pt-4 text-center">
          <p className="label">{hebrewDate(date)}</p>
          <h1 className="mt-1 font-serif text-[26px] text-ink">{gregorianLong(date)}</h1>
          <p className="mt-2 text-[15px] text-ink-soft">
            {n === SLOTS ? 'עשר תודות הושלמו 🤍' : `${n} מתוך 10 תודות`}
          </p>
          <Ornament className="mt-4" />
        </header>

        {day === undefined ? null : n === 0 ? (
          <p className="mt-10 text-center text-ink-faint">אין תודות שמורות ביום הזה.</p>
        ) : (
          <ol className="mt-6 space-y-3">
            {Array.from({ length: SLOTS }, (_, i) => {
              const it = day?.items[i];
              if (!it) return null;
              return (
                <li key={i} className="card animate-fade-up p-4" style={{ animationDelay: `${i * 50}ms` }}>
                  <div className="flex items-start gap-3">
                    <CheckCircle size={28} />
                    <div className="min-w-0 flex-1">
                      <div className="mb-1 flex items-center justify-between">
                        <span className="text-[12px] font-semibold text-gold-600">הודיה {i + 1}</span>
                        {isToday && (
                          <button onClick={() => go('flow/' + (i + 1))} className="flex items-center gap-1 rounded-full px-2 py-1 text-[13px] text-ink-faint hover:bg-sand-100" aria-label={`עריכת הודיה ${i + 1}`}>
                            <IconPen size={15} /> עריכה
                          </button>
                        )}
                      </div>
                      {it.kind === 'text' ? (
                        <p className="whitespace-pre-wrap font-serif text-[18px] leading-relaxed text-ink">{it.text}</p>
                      ) : (
                        <AudioPlayer audioId={it.audioId} durationMs={it.durationMs} />
                      )}
                    </div>
                  </div>
                </li>
              );
            })}
          </ol>
        )}

        {isToday && n < SLOTS && (
          <div className="mt-8 text-center">
            <button className="btn-primary" onClick={() => go('flow/')}>ממשיכים להודות</button>
          </div>
        )}

        {(newer || older) && (
          <nav className="mt-10 flex items-center justify-between text-[15px] font-semibold text-ink-soft">
            <button disabled={!newer} onClick={() => newer && go('day/' + newer, true)} className="flex items-center gap-1 rounded-full px-3 py-2 disabled:opacity-30">
              <IconArrowRight size={18} /> יום מאוחר יותר
            </button>
            <button disabled={!older} onClick={() => older && go('day/' + older, true)} className="flex items-center gap-1 rounded-full px-3 py-2 disabled:opacity-30">
              יום קודם <IconArrowLeft size={18} />
            </button>
          </nav>
        )}
      </main>
    </div>
  );
}
