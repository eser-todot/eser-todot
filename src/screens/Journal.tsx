import { useDeferredValue, useMemo, useState, type ReactNode } from 'react';
import { useData } from '../lib/store';
import { type Day, type Gratitude, SLOTS, filledCount } from '../lib/db';
import { go } from '../lib/router';
import { gregorianShort, hebrewDate, monthLabel, parseKey } from '../lib/date';
import { AudioPlayer, EmptyState, Page, PageTitle, TenMarks, two } from '../components/ui';
import { IconChevron, IconClose, IconMic, IconSearch } from '../components/icons';

type Filter = 'all' | 'text' | 'audio';
const FILTERS: { id: Filter; label: string }[] = [
  { id: 'all', label: 'כל ההודיות' },
  { id: 'text', label: 'כתובות' },
  { id: 'audio', label: 'קוליות' },
];

const strip = (s: string) => s.replace(/[֑-ׇ]/g, '').toLowerCase();

function Highlight({ text, q }: { text: string; q: string }) {
  if (!q) return <>{text}</>;
  const out: ReactNode[] = [];
  const hay = strip(text);
  const needle = strip(q);
  let i = 0;
  let k = 0;
  while (needle && (k = hay.indexOf(needle, i)) !== -1) {
    out.push(text.slice(i, k), <mark key={k} className="bg-gold/20 text-charcoal">{text.slice(k, k + needle.length)}</mark>);
    i = k + needle.length;
  }
  out.push(text.slice(i));
  return <>{out}</>;
}

export default function Journal() {
  const { days, today } = useData();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const q = useDeferredValue(query.trim());

  const evenings = days.length;
  const moments = days.reduce((n, d) => n + filledCount(d), 0);
  const searching = q !== '' || filter !== 'all';

  const results = useMemo(() => {
    if (!searching) return [];
    const needle = strip(q);
    const out: { day: Day; i: number; it: Gratitude }[] = [];
    for (const d of days)
      d.items.forEach((it, i) => {
        if (!it) return;
        if (filter !== 'all' && it.kind !== filter) return;
        if (needle && (it.kind !== 'text' || !strip(it.text).includes(needle))) return;
        out.push({ day: d, i, it });
      });
    return out;
  }, [days, q, filter, searching]);

  const months = useMemo(() => {
    const m = new Map<string, Day[]>();
    for (const d of days) m.set(d.date.slice(0, 7), [...(m.get(d.date.slice(0, 7)) ?? []), d]);
    return [...m.values()];
  }, [days]);

  if (days.length === 0) {
    return (
      <Page tab="journal">
        <PageTitle title="יומן ההודיה שלי" />
        <EmptyState title="היומן שלך מחכה לערב הראשון" body="כל הודיה שתשמרו תופיע כאן, יום אחרי יום, כמו דפים ביומן אישי."
          action={<button className="btn-primary" onClick={() => go('flow/1')}>מתחילים להודות</button>} />
      </Page>
    );
  }

  return (
    <Page tab="journal">
      <PageTitle title="יומן ההודיה שלי" />

      <section className="animate-enter mt-6 flex items-stretch gap-6" aria-label="סיכום">
        <Stat n={evenings} label={evenings === 1 ? 'ערב של הודיה' : 'ערבים של הודיה'} />
        <span className="w-px bg-line" />
        <Stat n={moments} label={moments === 1 ? 'רגע של התבוננות' : 'רגעים של התבוננות'} />
      </section>

      <div className="sticky top-0 z-10 -mx-6 mt-8 bg-ivory px-6 pb-2 pt-safe">
        <label className="flex items-center gap-3 border-b border-line py-3 focus-within:border-gold">
          <IconSearch size={20} className="text-muted" />
          <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="חיפוש בתודות"
            className="w-full bg-transparent text-body placeholder:text-faint focus:outline-none [&::-webkit-search-cancel-button]:hidden" />
          {query && <button className="icon-btn -my-2 h-9 w-9" onClick={() => setQuery('')} aria-label="ניקוי החיפוש"><IconClose size={18} /></button>}
        </label>
        <div className="mt-2 flex gap-5" role="radiogroup" aria-label="סינון">
          {FILTERS.map((f) => (
            <button key={f.id} role="radio" aria-checked={filter === f.id} onClick={() => setFilter(f.id)}
              className={`relative py-2 text-caption transition-colors ${filter === f.id ? 'font-medium text-charcoal' : 'text-muted'}`}>
              {f.label}
              <span className={`absolute inset-x-0 bottom-0 h-[2px] rounded-full bg-gold transition-opacity ${filter === f.id ? 'opacity-100' : 'opacity-0'}`} />
            </button>
          ))}
        </div>
      </div>

      {searching ? (
        <section className="animate-fade mt-4" aria-live="polite">
          <p className="text-micro text-muted">{results.length === 0 ? '' : results.length === 1 ? 'נמצאה הודיה אחת' : `נמצאו ${results.length} הודיות`}</p>
          {results.length === 0 ? (
            <EmptyState title="לא נמצאו הודיות" body={q ? `אין הודיות שמכילות „${q}”.` : 'אין עדיין הודיות מהסוג הזה.'} />
          ) : (
            <ul>
              {results.slice(0, 200).map(({ day, i, it }) => (
                <li key={day.date + i} className="border-b border-line py-5 last:border-b-0">
                  <button className="mb-2 flex w-full items-baseline justify-between text-start" onClick={() => go('day/' + day.date)}>
                    <span className="eyebrow">{day.date === today ? 'היום' : gregorianShort(day.date)} · הודיה {two(i + 1)}</span>
                    <IconChevron size={16} className="text-faint" />
                  </button>
                  {it.kind === 'text'
                    ? <p className="font-serif text-body-lg text-charcoal"><Highlight text={it.text} q={q} /></p>
                    : <AudioPlayer audioId={it.audioId} durationMs={it.durationMs} />}
                </li>
              ))}
            </ul>
          )}
        </section>
      ) : (
        months.map((list) => (
          <section key={list[0].date.slice(0, 7)} className="mt-8" aria-label={monthLabel(list[0].date)}>
            <h2 className="mb-1 text-heading font-light text-charcoal">{monthLabel(list[0].date)}</h2>
            <ul>
              {list.map((d) => <DayRow key={d.date} day={d} isToday={d.date === today} />)}
            </ul>
          </section>
        ))
      )}
    </Page>
  );
}

function Stat({ n, label }: { n: number; label: string }) {
  return (
    <div>
      <div className="text-[2.5rem] font-light leading-none tabular-nums text-charcoal">{n}</div>
      <div className="mt-2 text-caption text-muted">{label}</div>
    </div>
  );
}

function DayRow({ day, isToday }: { day: Day; isToday: boolean }) {
  const n = filledCount(day);
  const first = day.items.find((x): x is Extract<Gratitude, { kind: 'text' }> => x?.kind === 'text');
  const voices = day.items.filter((x) => x?.kind === 'audio').length;
  const date = parseKey(day.date);
  return (
    <li className="border-b border-line last:border-b-0">
      <button onClick={() => go('day/' + day.date)} className="flex w-full items-start gap-5 py-5 text-start">
        <div className="w-10 shrink-0 text-center">
          <div className="text-[1.75rem] font-light leading-none tabular-nums text-charcoal">{date.getDate()}</div>
          <div className="mt-1.5 text-micro text-muted">{new Intl.DateTimeFormat('he-IL', { weekday: 'short' }).format(date)}</div>
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-3">
            <span className="text-micro text-muted">{isToday ? 'היום · ' : ''}{hebrewDate(day.date)}</span>
          </div>
          {first ? (
            <p className="mt-1 line-clamp-2 font-serif text-body-lg text-charcoal">{first.text}</p>
          ) : (
            <p className="mt-1 inline-flex items-center gap-2 text-body text-muted"><IconMic size={16} className="text-gold" /> הודיות קוליות</p>
          )}
          <div className="mt-3 flex items-center gap-3">
            <TenMarks filled={day.items.map(Boolean)} />
            <span className="text-micro tabular-nums text-muted">{n === SLOTS ? 'הושלם' : `${n} / 10`}{voices ? ` · ${voices} קוליות` : ''}</span>
          </div>
        </div>
        <IconChevron size={18} className="mt-2 shrink-0 text-faint" />
      </button>
    </li>
  );
}
