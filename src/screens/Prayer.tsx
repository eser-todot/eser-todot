import { useState } from 'react';
import { useData } from '../lib/store';
import { PRAYERS } from '../data/prayers';
import { go } from '../lib/router';
import { Ornament, TopBar, useToast } from '../components/ui';
import { IconCopy, IconText } from '../components/icons';

const renderPara = (p: string) =>
  p.split(/(⟨[^⟩]*⟩)/g).map((seg, i) =>
    seg.startsWith('⟨') ? <span key={i} className="variant">({seg.slice(1, -1)})</span> : <span key={i}>{seg}</span>,
  );

export default function Prayer({ id }: { id: string }) {
  const prayer = PRAYERS.find((p) => p.id === id) ?? PRAYERS[0];
  const { settings, updateSettings } = useData();
  const toast = useToast();
  const [sizer, setSizer] = useState(false);
  const scale = settings.fontScale;
  const setScale = (v: number) => updateSettings({ fontScale: Math.round(Math.min(1.8, Math.max(0.8, v)) * 10) / 10 });

  const copy = async () => {
    const body = prayer.sections.map((s) => [s.note, ...s.paras].filter(Boolean).join('\n')).join('\n\n').replace(/⟨([^⟩]*)⟩/g, '($1)');
    const text = `${prayer.title}\n\n${body}`;
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
    }
    toast('הטקסט הועתק');
  };

  return (
    <div className="animate-fade min-h-dvh bg-ivory pb-16">
      <TopBar
        onBack={() => (history.length > 1 ? history.back() : go('prayers', true))}
        end={
          <div className="flex">
            <button onClick={() => setSizer((v) => !v)} className={`icon-btn ${sizer ? 'bg-cream text-charcoal' : ''}`} aria-label="גודל הטקסט" aria-expanded={sizer}><IconText size={20} /></button>
            <button onClick={copy} className="icon-btn" aria-label="העתקת הטקסט"><IconCopy size={20} /></button>
          </div>
        }
      />
      {sizer && (
        <div className="animate-fade mx-auto flex max-w-xl items-center gap-3 px-6 pb-3">
          <button className="btn-secondary min-h-11 flex-1" onClick={() => setScale(scale - 0.1)} disabled={scale <= 0.8} aria-label="הקטנת הטקסט">
            <span className="font-serif text-caption">א</span><span className="text-micro">−</span>
          </button>
          <span className="w-14 text-center text-micro tabular-nums text-muted" aria-live="polite">{Math.round(scale * 100)}%</span>
          <button className="btn-secondary min-h-11 flex-1" onClick={() => setScale(scale + 0.1)} disabled={scale >= 1.8} aria-label="הגדלת הטקסט">
            <span className="font-serif text-heading">א</span><span className="text-micro">+</span>
          </button>
        </div>
      )}
      <main className="mx-auto max-w-xl px-7">
        <header className="pt-8 text-center">
          <p className="eyebrow">{prayer.subtitle}</p>
          <h1 className="mt-3 font-serif text-[2.25rem] text-charcoal">{prayer.title}</h1>
          <Ornament className="mt-6" />
        </header>
        <article className="prayer mt-8 text-charcoal" style={{ fontSize: `${1.3125 * scale}rem` }}>
          {prayer.sections.map((s, si) => (
            <div key={si} className="mb-6">
              {s.note && <p className="mb-1 font-sans text-[0.62em] font-medium text-gold-ink">{s.note}</p>}
              {s.paras.map((p, pi) => <p key={pi} className="mb-4">{renderPara(p)}</p>)}
            </div>
          ))}
        </article>
        <Ornament className="mt-4" />
        <p className="mt-5 text-center text-micro text-muted">מקור הנוסח: {prayer.source} (ספריא)</p>
      </main>
    </div>
  );
}
