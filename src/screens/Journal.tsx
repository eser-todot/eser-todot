import { useMemo } from 'react';
import { useData, computeStats } from '../lib/store';
import { SLOTS, filledCount } from '../lib/db';
import { go } from '../lib/router';
import { gregorianShort, hebrewDate, monthLabel } from '../lib/date';
import { BottomNav, CheckCircle, ListLink, Ornament } from '../components/ui';
import { IconBook } from '../components/icons';

export default function Journal() {
  const { days, today } = useData();
  const stats = useMemo(() => computeStats(days, today), [days, today]);

  const groups = useMemo(() => {
    const m = new Map<string, typeof days>();
    for (const d of days) {
      const k = d.date.slice(0, 7);
      m.set(k, [...(m.get(k) ?? []), d]);
    }
    return [...m.entries()];
  }, [days]);

  return (
    <div className="pb-28">
      <main className="mx-auto max-w-xl px-5 pt-[max(env(safe-area-inset-top),20px)]">
        <header className="animate-fade-up pt-6 text-center">
          <h1 className="font-serif text-[34px] text-ink">יומן התודות שלי</h1>
          <Ornament className="mt-4" />
        </header>

        <section className="animate-fade-up mt-6 grid grid-cols-3 gap-3 [animation-delay:100ms]">
          <Stat value={stats.completeDays} label="ימים של עשר תודות" />
          <Stat value={stats.total} label="תודות בסך הכול" />
          <Stat value={stats.streak} label={stats.streak === 1 ? 'יום ברצף' : 'ימים ברצף'} accent />
        </section>
        <p className="animate-fade-up mt-4 text-center font-serif text-[16px] text-ink-soft [animation-delay:150ms]">
          {stats.total === 0
            ? 'כאן יתמלא היומן שלך, יום אחרי יום.'
            : stats.streak >= 2
              ? `איזה יופי — ${stats.streak} ערבים רצופים של הודיה.`
              : 'כל יום הוא הזדמנות חדשה להודות. כל תודה נחשבת.'}
        </p>

        {groups.length === 0 ? (
          <div className="card mt-8 flex flex-col items-center gap-4 px-6 py-10 text-center">
            <span className="grid h-14 w-14 place-items-center rounded-full bg-gold-300/25 text-gold-600"><IconBook /></span>
            <p className="text-ink-soft">עדיין אין כאן תודות שמורות.</p>
            <button className="btn-primary" onClick={() => go('flow/1')}>מתחילים להודות</button>
          </div>
        ) : (
          groups.map(([month, list]) => (
            <section key={month} className="mt-8">
              <h2 className="label mb-3 px-1">{monthLabel(list[0].date)}</h2>
              <div className="card divide-y divide-sand-200/70 px-4">
                {list.map((d) => {
                  const n = filledCount(d);
                  const full = n === SLOTS;
                  return (
                    <div key={d.date} className="py-3.5">
                      <ListLink onClick={() => go('day/' + d.date)}>
                        <span className="flex items-center gap-3">
                          {full ? <CheckCircle size={34} /> : (
                            <span className="grid h-[34px] w-[34px] place-items-center rounded-full bg-sand-100 font-serif text-[15px] text-ink-soft ring-1 ring-sand-200">{n}</span>
                          )}
                          <span>
                            <span className="block font-semibold text-ink">
                              {d.date === today ? 'היום' : gregorianShort(d.date)}
                            </span>
                            <span className="block text-[13px] text-ink-faint">
                              {hebrewDate(d.date)} · {full ? 'עשר תודות' : `${n} מתוך 10 תודות`}
                            </span>
                          </span>
                        </span>
                      </ListLink>
                    </div>
                  );
                })}
              </div>
            </section>
          ))
        )}
      </main>
      <BottomNav active="journal" />
    </div>
  );
}

function Stat({ value, label, accent }: { value: number; label: string; accent?: boolean }) {
  return (
    <div className="card px-2 py-4 text-center">
      <div className={`font-serif text-[32px] leading-none ${accent ? 'text-gold-500' : 'text-ink'}`}>{value}</div>
      <div className="mt-2 text-[12.5px] leading-tight text-ink-faint">{label}</div>
    </div>
  );
}
