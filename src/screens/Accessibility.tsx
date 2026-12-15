import type { ReactNode } from 'react';
import { useA11y, type A11y } from '../lib/a11y';
import { go } from '../lib/router';
import { Toggle, TopBar, useToast } from '../components/ui';
import { IconAccessibility } from '../components/icons';

const SIZES: { v: A11y['text']; label: string }[] = [
  { v: 0, label: 'רגיל' },
  { v: 1, label: 'גדול' },
  { v: 2, label: 'גדול יותר' },
  { v: 3, label: 'הכי גדול' },
];

export default function Accessibility() {
  const { a, update, reset, active } = useA11y();
  const toast = useToast();

  return (
    <div className="animate-fade min-h-dvh pb-16">
      <TopBar onBack={() => (history.length > 1 ? history.back() : go('settings', true))} title="נגישות" />
      <main className="mx-auto max-w-xl px-6">
        <header className="pt-4">
          <span className="grid h-12 w-12 place-items-center rounded-full bg-cream text-olive"><IconAccessibility size={26} /></span>
          <h1 className="mt-4 text-title font-light tracking-tight text-charcoal">נגישות</h1>
          <p className="mt-2 text-body text-muted">התאמת התצוגה לצרכים שלך. ההגדרות נשמרות במכשיר ופועלות בכל המסכים.</p>
        </header>

        {/* Text size */}
        <section className="mt-9" aria-labelledby="size-label">
          <h2 id="size-label" className="eyebrow mb-3">גודל הטקסט</h2>
          <div className="grid grid-cols-4 gap-2" role="radiogroup" aria-labelledby="size-label">
            {SIZES.map((s, i) => (
              <button key={s.v} role="radio" aria-checked={a.text === s.v} onClick={() => update({ text: s.v })}
                className={`flex min-h-20 flex-col items-center justify-center gap-1 rounded-md border transition ${
                  a.text === s.v ? 'border-olive bg-olive text-ivory' : 'border-line bg-cream/60 text-charcoal'}`}>
                <span className="font-serif leading-none" style={{ fontSize: `${1.05 + i * 0.3}rem` }} aria-hidden>א</span>
                <span className="text-micro">{s.label}</span>
              </button>
            ))}
          </div>
          <p className="mt-3 font-serif text-body-lg text-charcoal" aria-hidden>„תודה לך ה׳ על…” כך ייראה הטקסט.</p>
        </section>

        {/* Toggles */}
        <section className="mt-9" aria-labelledby="display-label">
          <h2 id="display-label" className="eyebrow mb-3">תצוגה וקריאה</h2>
          <div className="divide-y divide-line overflow-hidden rounded-lg bg-cream/60">
            <Option title="ניגודיות גבוהה" detail="טקסט, קווים וסימונים כהים וברורים יותר"
              checked={a.contrast} onChange={(v) => update({ contrast: v })} />
            <Option title="עצירת אנימציות" detail="בלי תנועה, הבהובים ומעברים"
              checked={a.motion} onChange={(v) => update({ motion: v })} />
            <Option title="הדגשת קישורים וכפתורים" detail="קו תחתון ומסגרת לכל מה שאפשר ללחוץ עליו"
              checked={a.links} onChange={(v) => update({ links: v })} />
            <Option title="גופן פשוט" detail="גופן ללא תגים במקום גופן היומן (התפילות נשארות בגופן המנוקד)"
              checked={a.plainFont} onChange={(v) => update({ plainFont: v })} />
            <Option title="ריווח מוגדל" detail="יותר מרווח בין אותיות, מילים ושורות"
              checked={a.spacing} onChange={(v) => update({ spacing: v })} />
          </div>
          <button className="btn-outline mt-4 w-full" disabled={!active} onClick={() => { reset(); toast('הגדרות הנגישות אופסו'); }}>
            איפוס הגדרות הנגישות
          </button>
        </section>

        {/* Statement */}
        <section className="mt-12 border-t border-line pt-8" aria-labelledby="statement">
          <h2 id="statement" className="text-heading font-normal text-charcoal">הצהרת נגישות</h2>
          <div className="mt-4 space-y-4 text-caption leading-relaxed text-muted">
            <p>
              „עשר תודות לה׳” נבנתה מתוך מחויבות לאפשר לכל אחד ואחת לעצור ולהודות, בנוחות ובכבוד.
              האפליקציה תוכננה לעמוד בהנחיות הנגישות הבינלאומיות WCAG 2.1 ברמה AA, ובתקן הישראלי 5568 ככל האפשר.
            </p>
            <Block title="מה נעשה באפליקציה">
              <li>ממשק בעברית מלאה, מימין לשמאל, עם הגדרת שפה וכיוון לקוראי מסך.</li>
              <li>ניגודיות צבעים שנבדקה לכל טקסט, ומצב ניגודיות גבוהה.</li>
              <li>הגדלת טקסט עד 140% בלי לשבור את המסכים.</li>
              <li>תיאורים לקוראי מסך לכל הכפתורים, המתגים וסימוני ההתקדמות.</li>
              <li>הכרזה על שם המסך במעבר בין מסכים, והודעות שמירה שמוקראות אוטומטית.</li>
              <li>אזורי לחיצה בגודל 44 פיקסלים לפחות, וסימון ברור של הרכיב שנבחר במקלדת.</li>
              <li>אפשרות לכתוב במקום להקליט, ולהקליט במקום לכתוב.</li>
              <li>כיבוד הגדרת „הפחתת תנועה” של המכשיר, ואפשרות לעצור אנימציות.</li>
            </Block>
            <Block title="מגבלות ידועות">
              <li>גל הקול בזמן הקלטה הוא קישוט חזותי בלבד. מצב ההקלטה והזמן מוצגים גם בטקסט.</li>
              <li>התראות ותזכורות תלויות ביכולות הדפדפן והמכשיר.</li>
              <li>נוסחי התפילות מנוקדים; ייתכן שחלק מקוראי המסך יקריאו את הניקוד באופן חלקי.</li>
            </Block>
            <p>
              נתקלת בקושי או שיש הצעה לשיפור? אפשר לפנות אלינו דרך{' '}
              <a className="text-olive underline underline-offset-4" href="https://github.com/g05556780683-dot/eser-todot/issues" target="_blank" rel="noopener noreferrer">
                עמוד הפניות של הפרויקט
              </a>.
            </p>
            <p className="text-micro">ההצהרה עודכנה בדצמבר 2026.</p>
          </div>
        </section>
      </main>
    </div>
  );
}

function Option({ title, detail, checked, onChange }: { title: string; detail: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="flex min-h-16 items-center gap-4 px-5 py-3">
      <div className="min-w-0 flex-1">
        <p className="text-body text-charcoal">{title}</p>
        <p className="text-micro text-muted">{detail}</p>
      </div>
      <Toggle checked={checked} onChange={onChange} label={title} />
    </div>
  );
}

function Block({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div>
      <h3 className="mb-1.5 font-medium text-charcoal">{title}</h3>
      <ul className="list-disc space-y-1 ps-5">{children}</ul>
    </div>
  );
}
