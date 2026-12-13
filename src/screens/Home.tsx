import { useEffect, useState } from 'react';
import { useData } from '../lib/store';
import { SLOTS, filledCount, firstEmpty } from '../lib/db';
import { go } from '../lib/router';
import { gregorianLong, hebrewDate, formatDuration } from '../lib/date';
import { BottomNav, CheckCircle, Ornament, PrayerButtons, ProgressDots } from '../components/ui';
import { IconMic, IconSparkle } from '../components/icons';

export const QUOTES = [
  'מוֹדָה אֲנִי לְפָנֶיךָ.',
  'על כל נשימה יש סיבה להודות.',
  'לפעמים צריך לעצור כדי לראות כמה טוב יש.',
  'היום הזה היה מלא בטובות, בואי נזכור אותן.',
  'כָּל הַנְּשָׁמָה תְּהַלֵּל יָהּ — על כל נשימה ונשימה.',
  'טוֹב לְהֹדוֹת לַה׳.',
  'מי שמחפש את הטוב — מוצא אותו בכל פינה.',
  'גם הרגעים הקטנים הם מתנות גדולות.',
];

function greeting() {
  const h = new Date().getHours();
  if (h < 4) return 'לילה טוב';
  if (h < 12) return 'בוקר טוב';
  if (h < 17) return 'צהריים טובים';
  if (h < 21) return 'ערב טוב';
  return 'לילה טוב';
}

export default function Home() {
  const { day, today, ready } = useData();
  const count = filledCount(day);
  const done = count === SLOTS;
  const [q, setQ] = useState(() => Math.floor(Math.random() * QUOTES.length));

  useEffect(() => {
    const iv = setInterval(() => setQ((x) => (x + 1) % QUOTES.length), 7000);
    return () => clearInterval(iv);
  }, []);

  const start = () => {
    if (done) go('day/' + today);
    else go('flow/' + (firstEmpty(day) + 1));
  };

  const cta = done ? 'צפייה בתודות של היום' : count === 0 ? 'מתחילים להודות' : 'ממשיכים להודות';

  return (
    <div className="pb-28">
      <main className="mx-auto max-w-xl px-5 pt-[max(env(safe-area-inset-top),20px)]">
        <section className="animate-fade-up pt-6 text-center">
          <p className="text-[13px] font-semibold text-ink-faint">
            {greeting()} · {hebrewDate(today)}
          </p>
          <h1 className="mt-4 font-serif text-[44px] font-medium leading-none tracking-tight text-ink">
            עשר תודות <span className="text-gold-500">לה׳</span>
          </h1>
          <Ornament className="mt-5" />
          <div className="relative mt-4 h-14">
            <p key={q} className="animate-fade absolute inset-x-0 px-4 font-serif text-[19px] leading-snug text-ink-soft">
              {QUOTES[q]}
            </p>
          </div>
        </section>

        <section className="card animate-fade-up relative mt-4 overflow-hidden px-6 pb-7 pt-8 text-center [animation-delay:120ms]">
          <div aria-hidden className="pointer-events-none absolute -top-24 left-1/2 h-56 w-56 -translate-x-1/2 rounded-full bg-gold-300/30 blur-3xl animate-breathe" />
          <div className="relative">
            <button onClick={start} disabled={!ready} className="btn-primary w-full max-w-xs py-5 text-xl">
              {done ? <IconSparkle /> : null}
              {cta}
            </button>
            <p className="mt-6 text-[15px] text-ink-soft">
              <span className="font-serif text-3xl font-medium text-ink">{count}</span>
              <span className="mx-1.5">מתוך</span>
              <span className="font-serif text-xl text-ink">10</span>
              <span className="ms-1.5">תודות</span>
            </p>
            <div className="mt-4">
              <ProgressDots filled={day.items.map(Boolean)} onSelect={(i) => go('flow/' + (i + 1))} />
            </div>
            {done && <p className="mt-5 font-serif text-[17px] text-sage-600">השלמת את עשר התודות של היום 🤍</p>}
            {count > 0 && !done && (
              <p className="mt-5 text-[14px] text-ink-faint">ההתקדמות נשמרה — אפשר להמשיך מהודיה {firstEmpty(day) + 1}</p>
            )}
          </div>
        </section>

        {count > 0 && (
          <section className="animate-fade-up mt-7 [animation-delay:200ms]">
            <h2 className="label mb-3 px-1">התודות של היום · {gregorianLong(today)}</h2>
            <ol className="space-y-2.5">
              {day.items.map((it, i) =>
                it ? (
                  <li key={i}>
                    <button onClick={() => go('flow/' + (i + 1))}
                      className="card flex w-full items-start gap-3 px-4 py-3.5 text-start transition hover:shadow-lift active:scale-[0.99]">
                      <CheckCircle size={26} />
                      <span className="min-w-0 flex-1 pt-0.5">
                        <span className="me-2 text-[12px] font-semibold text-gold-600">{i + 1}</span>
                        {it.kind === 'text' ? (
                          <span className="line-clamp-2 font-serif text-[16.5px] leading-relaxed text-ink">{it.text}</span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 text-[15px] text-ink-soft">
                            <IconMic size={17} className="text-sage-600" /> הודיה קולית · {formatDuration(it.durationMs)}
                          </span>
                        )}
                      </span>
                    </button>
                  </li>
                ) : null,
              )}
            </ol>
          </section>
        )}

        <section className="animate-fade-up mt-9 [animation-delay:260ms]">
          <Ornament className="mb-4" />
          <PrayerButtons />
        </section>
      </main>
      <BottomNav active="home" />
    </div>
  );
}
