import { useEffect, useMemo, useRef, useState } from 'react';
import { useData } from '../lib/store';
import { SLOTS, filledCount, firstEmpty, putAudio, uid, type Gratitude } from '../lib/db';
import { go } from '../lib/router';
import { formatDuration } from '../lib/date';
import { recordingSupported, useRecorder } from '../lib/recorder';
import { AudioPlayer, CheckCircle, ProgressDots, TopBar, useToast } from '../components/ui';
import { IconArrowLeft, IconArrowRight, IconMic, IconPen, IconRedo, IconStop, IconTrash } from '../components/icons';

const PROMPTS = [
  'מי האדם שהאיר לך את היום?',
  'איזה רגע קטן גרם לך לחייך?',
  'על מה בגוף אפשר להודות היום?',
  'במה הצלחת להתמודד היום, אפילו קצת?',
  'איזה דבר פשוט בבית משמח אותך?',
  'איזו מילה טובה שמעת או אמרת היום?',
  'מה למדת היום?',
  'איזה קושי התברר כטובה?',
  'על איזה מאכל, ריח או צליל אפשר להודות?',
  'למי היית רוצה להגיד תודה?',
];

const draftKey = (date: string, i: number) => `eser-todot:draft:${date}:${i}`;

export default function Flow({ index: routeIndex }: { index: number }) {
  const { day, today, saveItem, ready } = useData();
  const toast = useToast();
  const index = routeIndex >= 0 ? routeIndex : Math.max(0, firstEmpty(day));
  const saved = day.items[index] ?? null;

  const [mode, setMode] = useState<'text' | 'audio'>('text');
  const [text, setText] = useState('');
  const [reRecord, setReRecord] = useState(false);
  const [saving, setSaving] = useState(false);
  const [celebrate, setCelebrate] = useState(false);
  const [prompt, setPrompt] = useState<string | null>(null);
  const rec = useRecorder();
  const taRef = useRef<HTMLTextAreaElement>(null);

  // (Re)initialise when moving between steps or once data loads.
  useEffect(() => {
    if (!ready) return;
    const draft = localStorage.getItem(draftKey(today, index));
    if (saved?.kind === 'audio' && draft == null) {
      setMode('audio');
      setText('');
    } else {
      setMode(draft != null || saved?.kind === 'text' || !saved ? 'text' : 'audio');
      setText(draft ?? (saved?.kind === 'text' ? saved.text : ''));
    }
    setReRecord(false);
    setPrompt(null);
    rec.reset();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index, ready, today]);

  // Keep text drafts so nothing is lost if she leaves mid-sentence.
  useEffect(() => {
    if (!ready) return;
    const original = saved?.kind === 'text' ? saved.text : '';
    if (text && text !== original) localStorage.setItem(draftKey(today, index), text);
    else localStorage.removeItem(draftKey(today, index));
  }, [text, index, today, ready, saved]);

  const showRecorder = mode === 'audio' && (saved?.kind !== 'audio' || reRecord);
  const canSave = useMemo(() => {
    if (saving) return false;
    if (mode === 'text') return text.trim().length > 0 && !(saved?.kind === 'text' && saved.text === text.trim());
    return rec.state === 'recorded' && !!rec.blob;
  }, [mode, text, saved, rec.state, rec.blob, saving]);

  const isEdit = !!saved;
  const filled = day.items.map(Boolean);

  const leaveGuard = () =>
    rec.state === 'recording' || rec.state === 'recorded' ? window.confirm('ההקלטה עוד לא נשמרה. להמשיך בלי לשמור אותה?') : true;

  const navigate = (i: number) => {
    if (i === index || i < 0 || i >= SLOTS) return;
    if (!leaveGuard()) return;
    rec.stop();
    go('flow/' + (i + 1), true);
  };

  const save = async () => {
    if (!canSave) return;
    setSaving(true);
    try {
      let item: Gratitude;
      if (mode === 'text') {
        item = { kind: 'text', text: text.trim(), savedAt: Date.now() };
      } else {
        const id = uid();
        const mime = rec.blob!.type || 'audio/webm';
        await putAudio({ id, blob: rec.blob!, mime, createdAt: Date.now() });
        item = { kind: 'audio', audioId: id, mime, durationMs: rec.duration, savedAt: Date.now() };
      }
      const { justCompleted, day: next } = await saveItem(index, item);
      localStorage.removeItem(draftKey(today, index));
      navigator.vibrate?.(18);
      setCelebrate(true);
      await new Promise((r) => setTimeout(r, 1150));
      setCelebrate(false);
      if (justCompleted) go('complete', true);
      else if (filledCount(next) === SLOTS) {
        toast('ההודיה עודכנה');
        go('day/' + today, true);
      } else {
        const n = firstEmpty(next, index + 1);
        go('flow/' + (n + 1), true);
      }
    } catch (e) {
      console.error(e);
      toast('לא הצלחנו לשמור. אפשר לנסות שוב.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex min-h-dvh flex-col">
      <TopBar
        onBack={() => leaveGuard() && go('', true)}
        title={<span className="text-[15px] font-sans font-semibold text-ink-soft">{filledCount(day)} מתוך 10 נשמרו</span>}
      />

      <main className="mx-auto flex w-full max-w-xl flex-1 flex-col px-5 pb-8">
        <div className="pt-2">
          <ProgressDots filled={filled} current={index} onSelect={navigate} size="sm" />
        </div>

        <section key={index} className="animate-fade-up mt-7 text-center">
          <p className="label">הודיה {index + 1} מתוך 10</p>
          <h1 className="mt-2 font-serif text-[28px] leading-tight text-ink">על מה נודה היום?</h1>
          <div className="mt-2 min-h-6">
            {prompt ? (
              <p className="animate-fade text-[15px] text-sage-600">{prompt}</p>
            ) : (
              <button className="text-[14px] text-ink-faint underline decoration-sand-300 underline-offset-4"
                onClick={() => setPrompt(PROMPTS[Math.floor(Math.random() * PROMPTS.length)])}>
                רעיון להשראה?
              </button>
            )}
          </div>
        </section>

        {/* Mode switch */}
        <div className="mx-auto mt-5 grid w-full max-w-xs grid-cols-2 rounded-full bg-sand-100 p-1 ring-1 ring-sand-200" role="tablist">
          {([['text', 'כתיבה', IconPen], ['audio', 'הקלטה', IconMic]] as const).map(([m, label, Icon]) => (
            <button key={m} role="tab" aria-selected={mode === m} disabled={rec.state === 'recording'}
              onClick={() => setMode(m)}
              className={`flex items-center justify-center gap-1.5 rounded-full py-2.5 text-[15px] font-semibold transition ${mode === m ? 'bg-paper text-ink shadow-soft' : 'text-ink-faint'}`}>
              <Icon size={18} /> {label}
            </button>
          ))}
        </div>

        <section className="card mt-5 flex-1 p-5">
          {mode === 'text' ? (
            <div className="flex h-full flex-col">
              <textarea
                ref={taRef}
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="תודה לך ה׳ על..."
                aria-label={`הודיה ${index + 1}`}
                rows={5}
                className="min-h-40 w-full flex-1 resize-none bg-transparent font-serif text-[21px] leading-[1.75] text-ink placeholder:text-sand-300 focus:outline-none"
              />
              {saved?.kind === 'audio' && (
                <p className="mt-2 text-[13px] text-ink-faint">שמירת טקסט תחליף את ההקלטה הקיימת בהודיה זו.</p>
              )}
            </div>
          ) : showRecorder ? (
            <Recorder rec={rec} onCancelReRecord={saved?.kind === 'audio' ? () => setReRecord(false) : undefined} />
          ) : saved?.kind === 'audio' ? (
            <div className="flex h-full flex-col items-center justify-center gap-5 py-6">
              <CheckCircle size={44} />
              <p className="font-serif text-lg text-ink">ההודיה הקולית שמורה</p>
              <div className="w-full"><AudioPlayer audioId={saved.audioId} durationMs={saved.durationMs} /></div>
              <button className="btn-ghost text-[15px]" onClick={() => { setReRecord(true); rec.reset(); }}>
                <IconRedo size={18} /> הקלטה מחדש
              </button>
            </div>
          ) : null}
        </section>

        <div className="mt-6 flex flex-col items-center gap-4">
          <button onClick={save} disabled={!canSave} className="btn-primary w-full max-w-sm">
            {saving ? 'שומרים…' : isEdit ? 'שמירת השינויים' : 'שמירת ההודיה'}
          </button>
          <div className="flex w-full max-w-sm items-center justify-between text-[15px] font-semibold text-ink-soft">
            <button onClick={() => navigate(index - 1)} disabled={index === 0} className="flex items-center gap-1 rounded-full px-3 py-2 disabled:opacity-30">
              <IconArrowRight size={18} /> הקודמת
            </button>
            <button onClick={() => navigate(index + 1)} disabled={index === SLOTS - 1} className="flex items-center gap-1 rounded-full px-3 py-2 disabled:opacity-30">
              הבאה <IconArrowLeft size={18} />
            </button>
          </div>
        </div>
      </main>

      {celebrate && (
        <div className="animate-fade fixed inset-0 z-50 grid place-items-center bg-cream/75 backdrop-blur-sm" role="status" aria-label="ההודיה נשמרה">
          <div className="flex flex-col items-center gap-4">
            <div className="relative grid place-items-center">
              <span className="absolute h-28 w-28 rounded-full bg-sage-400/30 animate-pulse-ring" />
              <CheckCircle size={96} animate />
            </div>
            <p className="pop font-serif text-2xl text-ink [animation-delay:200ms]">תודה {index + 1} נשמרה</p>
          </div>
        </div>
      )}
    </div>
  );
}

function Recorder({ rec, onCancelReRecord }: { rec: ReturnType<typeof useRecorder>; onCancelReRecord?: () => void }) {
  if (!recordingSupported()) {
    return <p className="py-10 text-center text-ink-soft">הדפדפן הזה אינו תומך בהקלטה. אפשר לכתוב את ההודיה במקום.</p>;
  }
  const recording = rec.state === 'recording';
  if (rec.state === 'recorded' && rec.blob) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-5 py-6">
        <p className="font-serif text-lg text-ink">אפשר להאזין להקלטה לפני השמירה</p>
        <div className="w-full"><AudioPlayer blob={rec.blob} durationMs={rec.duration} /></div>
        <button className="btn-ghost text-[15px]" onClick={rec.reset}>
          <IconTrash size={18} /> מחיקה והקלטה מחדש
        </button>
      </div>
    );
  }
  return (
    <div className="flex h-full flex-col items-center justify-center gap-4 py-6">
      <div className="relative grid h-40 w-40 place-items-center">
        {recording && (
          <>
            <span className="absolute inset-4 rounded-full bg-sage-400/25 animate-pulse-ring" />
            <span className="absolute inset-4 rounded-full bg-sage-400/20 transition-transform duration-100" style={{ transform: `scale(${1 + rec.level * 0.45})` }} />
          </>
        )}
        <button
          onClick={recording ? rec.stop : rec.start}
          disabled={rec.state === 'requesting'}
          aria-label={recording ? 'עצירת הקלטה' : 'התחלת הקלטה'}
          className={`relative grid h-28 w-28 place-items-center rounded-full text-white transition active:scale-95 ${recording ? 'bg-gradient-to-br from-sage-500 to-sage-700 shadow-lift' : 'bg-gradient-to-br from-gold-400 to-gold-600 shadow-glow'}`}>
          {recording ? <IconStop size={40} /> : <IconMic size={44} />}
        </button>
      </div>
      <p className="h-7 font-serif text-2xl tabular-nums text-ink" aria-live="polite">
        {recording ? formatDuration(rec.elapsed) : ''}
      </p>
      <p className="text-center text-[15px] text-ink-soft">
        {rec.state === 'requesting' ? 'מבקשים גישה למיקרופון…' : recording ? 'מקליטים… לחיצה נוספת לעצירה' : 'לוחצים על המיקרופון ומדברים מהלב'}
      </p>
      {rec.error && <p className="rounded-2xl bg-gold-300/20 px-4 py-3 text-center text-[14px] text-gold-600">{rec.error}</p>}
      {onCancelReRecord && !recording && (
        <button className="text-[14px] text-ink-faint underline underline-offset-4" onClick={onCancelReRecord}>
          ביטול — השארת ההקלטה הקודמת
        </button>
      )}
    </div>
  );
}
