import { useData } from '../lib/store';
import { PRAYERS } from '../data/prayers';
import { go } from '../lib/router';
import { Ornament, TopBar, useToast } from '../components/ui';
import { IconCopy, IconMinus, IconPlus } from '../components/icons';

const renderPara = (p: string) =>
  p.split(/(⟨[^⟩]*⟩)/g).map((seg, i) =>
    seg.startsWith('⟨') ? <span key={i} className="variant">({seg.slice(1, -1)})</span> : <span key={i}>{seg}</span>,
  );

export default function Prayer({ id }: { id: string }) {
  const prayer = PRAYERS.find((p) => p.id === id) ?? PRAYERS[0];
  const { settings, updateSettings } = useData();
  const toast = useToast();
  const scale = settings.fontScale;

  const setScale = (v: number) => updateSettings({ fontScale: Math.round(Math.min(1.8, Math.max(0.8, v)) * 10) / 10 });

  const copy = async () => {
    const body = prayer.sections
      .map((s) => [s.note, ...s.paras].filter(Boolean).join('\n'))
      .join('\n\n')
      .replace(/⟨([^⟩]*)⟩/g, '($1)');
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
    <div className="min-h-dvh bg-[#fffaf1] pb-16">
      <TopBar
        onBack={() => (history.length > 1 ? history.back() : go('', true))}
        title={<span className="text-[16px]">{prayer.title.replace(/[֑-ׇ]/g, '')}</span>}
        right={
          <div className="flex items-center gap-1">
            <button onClick={() => setScale(scale - 0.1)} className="grid h-10 w-10 place-items-center rounded-full text-ink-soft hover:bg-sand-100" aria-label="הקטנת גופן"><IconMinus size={18} /></button>
            <span className="w-9 text-center text-[12px] tabular-nums text-ink-faint">{Math.round(scale * 100)}%</span>
            <button onClick={() => setScale(scale + 0.1)} className="grid h-10 w-10 place-items-center rounded-full text-ink-soft hover:bg-sand-100" aria-label="הגדלת גופן"><IconPlus size={18} /></button>
            <button onClick={copy} className="grid h-10 w-10 place-items-center rounded-full text-ink-soft hover:bg-sand-100" aria-label="העתקת הטקסט"><IconCopy size={19} /></button>
          </div>
        }
      />
      <main className="mx-auto max-w-xl px-6">
        <header className="pt-6 text-center">
          <h1 className="font-serif text-[36px] font-medium text-ink">{prayer.title}</h1>
          <p className="mt-1 text-[14px] text-ink-faint">{prayer.subtitle}</p>
          <Ornament className="mt-5" />
        </header>
        <article className="prayer-text mt-6 text-ink" style={{ fontSize: `${21 * scale}px` }}>
          {prayer.sections.map((s, si) => (
            <div key={si} className="mb-5">
              {s.note && <p className="mb-1 font-sans text-[0.68em] font-semibold text-gold-600">{s.note}</p>}
              {s.paras.map((p, pi) => (
                <p key={pi} className="mb-3">{renderPara(p)}</p>
              ))}
            </div>
          ))}
        </article>
        <Ornament className="mt-6" />
        <p className="mt-4 text-center text-[12px] text-ink-faint">מקור הנוסח: {prayer.source} (ספריא)</p>
        <div className="mt-6 flex justify-center">
          <button className="btn-ghost" onClick={copy}><IconCopy size={18} /> העתקת הטקסט</button>
        </div>
      </main>
    </div>
  );
}
