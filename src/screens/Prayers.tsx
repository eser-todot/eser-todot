import { PRAYERS } from '../data/prayers';
import { go } from '../lib/router';
import { Page, PageTitle } from '../components/ui';
import { IconChevron } from '../components/icons';

export default function Prayers() {
  return (
    <Page tab="prayers">
      <PageTitle title="רגע של תודה" subtitle="מילים עתיקות להודיה, לקריאה בשקט." />
      <div className="mt-8 grid gap-4">
        {PRAYERS.map((p, i) => (
          <button key={p.id} onClick={() => go('prayer/' + p.id)} aria-label={`${p.title.replace(/[\u0591-\u05C7]/g, '')}, ${p.subtitle}. לקריאה`}
            className="animate-enter group relative overflow-hidden rounded-lg bg-cream/70 px-6 pb-6 pt-7 text-start transition active:scale-[0.99]"
            style={{ animationDelay: `${i * 80}ms` }}>
            <span aria-hidden className="pointer-events-none absolute -top-6 end-3 select-none font-serif text-[9rem] leading-none text-gold/25">{p.mark}</span>
            <span className="relative block">
              <span className="eyebrow">{p.subtitle}</span>
              <span className="mt-2 block font-serif text-[1.875rem] leading-tight text-charcoal">{p.title}</span>
              <span className="mt-3 block max-w-[17rem] text-caption text-muted">{p.description}</span>
              <span className="mt-6 inline-flex items-center gap-1.5 text-caption font-medium text-olive">
                לקריאה <IconChevron size={16} className="transition-transform group-hover:-translate-x-1" />
              </span>
            </span>
          </button>
        ))}
      </div>
      <p className="mt-10 text-center text-micro text-muted">הנוסחים מתוך ספריא: תהילים בנוסח תנ״ך מנוקד, נשמת בנוסח ספרד.</p>
    </Page>
  );
}
