import { useData } from '../lib/store';
import { SLOTS, filledCount, firstEmpty } from '../lib/db';
import { go } from '../lib/router';
import { formatDuration, hebrewDate, gregorianLong } from '../lib/date';
import { LightRing, Page, Wordmark, two } from '../components/ui';
import { IconAccessibility, IconChevron, IconMic } from '../components/icons';

export default function Home() {
  const { day, today } = useData();
  const count = filledCount(day);
  const done = count === SLOTS;
  const started = count > 0 && !done;

  const heading = done ? 'עשר תודות. היום הושלם.' : started ? 'היום שלך כבר התחיל' : 'מה היה טוב היום?';
  const sub = done
    ? 'ראית את הטוב ונתת לו מקום. אפשר לחזור ולקרוא בכל רגע.'
    : started
      ? `${count} תודות כבר נשמרו. נשארו עוד ${SLOTS - count}.`
      : 'עשר הזדמנויות לעצור ולראות את החסד שמלווה אותך.';
  const cta = done ? 'לקרוא את התודות של היום' : started ? 'ממשיכים מאיפה שעצרנו' : 'מתחילים להודות';
  const onCta = () => (done ? go('day/' + today) : go('flow/' + (firstEmpty(day) + 1)));

  return (
    <Page tab="home">
      <header className="pt-safe animate-fade relative pt-8">
        <Wordmark />
        <button onClick={() => go('accessibility')} className="icon-btn absolute end-[-0.5rem] top-[calc(max(env(safe-area-inset-top),12px)+1.25rem)]" aria-label="הגדרות נגישות">
          <IconAccessibility size={22} />
        </button>
      </header>

      <section className="mt-6 flex flex-col items-center text-center">
        <div className="animate-fade [animation-delay:80ms]">
          <LightRing filled={day.items.map(Boolean)} />
        </div>

        <p className="animate-enter mt-6 text-micro text-muted [animation-delay:160ms]">{hebrewDate(today)}</p>
        <h1 className="animate-enter mt-2 text-display font-light tracking-tight text-charcoal [animation-delay:200ms]">{heading}</h1>
        <p className="animate-enter mt-3 max-w-[19rem] text-body text-muted [animation-delay:260ms]">{sub}</p>

        <button onClick={onCta} className="btn-primary animate-enter mt-9 w-full max-w-[20rem] [animation-delay:320ms]">
          {cta}
        </button>
      </section>

      {count > 0 && (
        <section className="animate-enter mt-14 [animation-delay:380ms]" aria-labelledby="today-list">
          <div className="mb-1 flex items-baseline justify-between">
            <h2 id="today-list" className="eyebrow">התודות של היום</h2>
            <span className="text-micro text-muted">{gregorianLong(today)}</span>
          </div>
          <ol>
            {day.items.map((it, i) =>
              it ? (
                <li key={i} className="border-b border-line last:border-b-0">
                  <button onClick={() => go('flow/' + (i + 1))} className="flex w-full items-start gap-4 py-4 text-start" aria-label={`עריכת הודיה ${i + 1}`}>
                    <span className="w-6 pt-1 text-micro tabular-nums text-gold-ink">{two(i + 1)}</span>
                    <span className="min-w-0 flex-1">
                      {it.kind === 'text' ? (
                        <span className="line-clamp-2 font-serif text-body-lg text-charcoal">{it.text}</span>
                      ) : (
                        <span className="inline-flex items-center gap-2 pt-0.5 text-body text-muted">
                          <IconMic size={18} className="text-gold" /> הודיה קולית · {formatDuration(it.durationMs)}
                        </span>
                      )}
                    </span>
                    <IconChevron size={18} className="mt-1.5 shrink-0 text-faint" />
                  </button>
                </li>
              ) : null,
            )}
          </ol>
        </section>
      )}

      {count === 0 && (
        <p className="animate-enter mt-14 text-center font-serif text-body-lg text-muted [animation-delay:420ms]">
          „טוֹב לְהֹדוֹת לַה׳”
        </p>
      )}
    </Page>
  );
}
