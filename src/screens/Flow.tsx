import { useEffect, useMemo, useRef, useState } from 'react';
import { useData } from '../lib/store';
import { SLOTS, filledCount, firstEmpty, putAudio, uid, type Gratitude } from '../lib/db';
import { go } from '../lib/router';
import { formatDuration } from '../lib/date';
import { recordingSupported, useRecorder } from '../lib/recorder';
import { AudioPlayer, GoldCheck, LiveWaveform, Segmented, StepLine, TopBar, two, useConfirm, useToast } from '../components/ui';
import { IconBack, IconForward, IconMic, IconPen, IconRedo, IconStop } from '../components/icons';

const PROMPTS = [
  'מי האיר לך את היום?',
  'איזה רגע קטן הביא חיוך?',
  'על מה בגוף אפשר להודות היום?',
  'במה הצלחת להתמודד היום, אפילו קצת?',
  'איזה דבר פשוט בבית משמח אותך?',
  'איזו מילה טובה נאמרה היום?',
  'מה למדת היום?',
  'איזה קושי התברר כטובה?',
  'על איזה מאכל, ריח או צליל אפשר להודות?',
  'למי היית רוצה להגיד תודה?',
];

const draftKey = (date: string, i: number) => `eser-todot:draft:${date}:${i}`;

export default function Flow({ index: routeIndex }: { index: number }) {
  const { day, today, saveItem, ready } = useData();
  const toast = useToast();
  const confirm = useConfirm();
  const index = routeIndex >= 0 ? routeIndex : Math.max(0, firstEmpty(day));
  const saved = day.items[index] ?? null;

  const [mode, setMode] = useState<'text' | 'audio'>('text');
  const [text, setText] = useState('');
  const [reRecord, setReRecord] = useState(false);
  const [saving, setSaving] = useState(false);
  const [moment, setMoment] = useState(false);
  const [prompt, setPrompt] = useState<string | null>(null);
  const rec = useRecorder();
  const taRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (!ready) return;
    const draft = localStorage.getItem(draftKey(today, index));
    if (saved?.kind === 'audio' && draft == null) {
      setMode('audio');
      setText('');
    } else {
      setMode('text');
      setText(draft ?? (saved?.kind === 'text' ? saved.text : ''));
    }
    setReRecord(false);
    setPrompt(null);
    rec.reset();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index, ready, today]);

  useEffect(() => {
    if (!ready) return;
    const original = saved?.kind === 'text' ? saved.text : '';
    if (text && text !== original) localStorage.setItem(draftKey(today, index), text);
    else localStorage.removeItem(draftKey(today, index));
  }, [text, index, today, ready, saved]);

  const dirty = useMemo(() => {
    if (mode === 'text') return text.trim().length > 0 && !(saved?.kind === 'text' && saved.text === text.trim());
    return rec.state === 'recorded' && !!rec.blob;
  }, [mode, text, saved, rec.state, rec.blob]);

  const count = filledCount(day);
  const nextIndex = firstEmpty(day, index + 1);

  const guard = async () => {
    if (rec.state !== 'recording' && rec.state !== 'recorded') return true;
    const ok = await confirm({ title: 'ההקלטה עוד לא נשמרה', body: 'אם נמשיך, ההקלטה הזו לא תישמר.', confirm: 'להמשיך בלי לשמור', cancel: 'להישאר ולשמור' });
    if (ok) rec.stop();
    return ok;
  };

  const navigate = async (i: number) => {
    if (i === index || i < 0 || i >= SLOTS) return;
    if (await guard()) go('flow/' + (i + 1), true);
  };

  const save = async () => {
    if (!dirty || saving) return;
    setSaving(true);
    try {
      let item: Gratitude;
      if (mode === 'text') item = { kind: 'text', text: text.trim(), savedAt: Date.now() };
      else {
        const id = uid();
        const mime = rec.blob!.type || 'audio/webm';
        await putAudio({ id, blob: rec.blob!, mime, createdAt: Date.now() });
        item = { kind: 'audio', audioId: id, mime, durationMs: rec.duration, savedAt: Date.now() };
      }
      const { justCompleted, day: next } = await saveItem(index, item);
      localStorage.removeItem(draftKey(today, index));
      navigator.vibrate?.(12);
      setMoment(true);
      await new Promise((r) => setTimeout(r, 1350));
      if (justCompleted) go('complete', true);
      else if (filledCount(next) === SLOTS) {
        toast('השינויים נשמרו');
        go('day/' + today, true);
      } else go('flow/' + (firstEmpty(next, index + 1) + 1), true);
      setMoment(false);
    } catch (e) {
      console.error(e);
      toast('השמירה לא הצליחה. אפשר לנסות שוב.');
    } finally {
      setSaving(false);
    }
  };

  // Primary action adapts: save when there is something new, otherwise move on.
  const primary = dirty
    ? { label: saving ? 'שומרים…' : saved ? 'שמירת השינויים' : 'שמירת ההודיה', run: save, disabled: saving }
    : saved && count < SLOTS
      ? { label: 'להודיה הבאה', run: () => navigate(nextIndex), disabled: false }
      : saved
        ? { label: 'לכל התודות של היום', run: () => go('day/' + today, true), disabled: false }
        : { label: 'שמירת ההודיה', run: save, disabled: true };

  return (
    <div className="flex min-h-dvh flex-col bg-ivory">
      <TopBar
        onBack={async () => (await guard()) && go('', true)}
        title={<span className="tabular-nums tracking-wide text-charcoal">הודיה <b className="font-medium">{two(index + 1)}</b> <span className="text-faint">/ 10</span></span>}
      />
      <div className="mx-auto w-full max-w-xl px-6">
        <StepLine filled={day.items.map(Boolean)} current={index} onSelect={navigate} />
      </div>

      <main key={index} className="step-in mx-auto flex w-full max-w-xl flex-1 flex-col px-6 pt-8">
        <h1 className="text-title font-light tracking-tight text-charcoal">על מה הלב שלך רוצה להודות היום?</h1>
        <div className="mt-2 min-h-7">
          {prompt ? (
            <p className="animate-fade text-body text-gold-ink">{prompt}</p>
          ) : (
            <button className="text-caption text-muted underline decoration-line decoration-1 underline-offset-[6px] hover:text-charcoal"
              onClick={() => setPrompt(PROMPTS[(index + Math.floor(Math.random() * 3)) % PROMPTS.length])}>
              רעיון להשראה
            </button>
          )}
        </div>

        <div className="mt-6 flex flex-1 flex-col justify-start">
          {mode === 'text' ? (
            <>
              <textarea
                ref={taRef}
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="תודה לך ה׳ על..."
                aria-label={`הודיה ${index + 1}`}
                dir="rtl"
                className="ruled min-h-[13.5rem] max-h-[50dvh] w-full resize-none bg-transparent font-serif text-[1.25rem] text-charcoal placeholder:text-faint focus:outline-none"
                style={{ ['--lh' as string]: '2.25rem', lineHeight: '2.25rem' }}
              />
              {saved?.kind === 'audio' && <p className="mt-3 text-micro text-muted">שמירת טקסט תחליף את ההקלטה של הודיה זו.</p>}
            </>
          ) : (
            <RecordPanel rec={rec} saved={saved?.kind === 'audio' && !reRecord ? saved : null}
              onReRecord={() => { rec.reset(); setReRecord(true); }}
              onKeepOld={saved?.kind === 'audio' && reRecord ? () => { rec.reset(); setReRecord(false); } : undefined} />
          )}
        </div>

        <div className="mt-6 flex items-center justify-between text-muted">
          <button className="btn-text" onClick={() => navigate(index - 1)} disabled={index === 0}><IconBack size={18} /> הקודמת</button>
          <button className="btn-text" onClick={() => navigate(index + 1)} disabled={index === SLOTS - 1}>הבאה <IconForward size={18} /></button>
        </div>
      </main>

      <footer className="pb-safe sticky bottom-0 z-10 border-t border-line/70 bg-ivory">
        <div className="mx-auto flex max-w-xl flex-wrap items-center gap-3 px-6 py-3">
          <div className="flex min-w-[12.5rem] flex-1">
          <Segmented
            value={mode}
            onChange={(m) => setMode(m)}
            disabled={rec.state === 'recording'}
            options={[
              { value: 'text', label: 'כתיבה', icon: <IconPen size={17} /> },
              { value: 'audio', label: 'הקלטה', icon: <IconMic size={17} /> },
            ]}
          />
          </div>
          <button onClick={primary.run} disabled={primary.disabled} className="btn-primary min-h-[52px] min-w-[8.5rem] flex-[1.3] whitespace-nowrap px-4">{primary.label}</button>
        </div>
      </footer>

      {moment && (
        <div className="animate-fade fixed inset-0 z-50 grid place-items-center bg-ivory/90" role="status">
          <div className="flex flex-col items-center">
            <div className="relative grid h-28 w-28 place-items-center">
              <span className="light-orb spark absolute inset-0 rounded-full" />
              <GoldCheck size={64} />
            </div>
            <p className="animate-enter mt-5 text-heading font-light text-charcoal [animation-delay:380ms]">הודיה נוספת נשמרה בלב.</p>
            <p className="animate-enter mt-1 text-micro tabular-nums text-muted [animation-delay:480ms]">{filledCount(day)} מתוך 10</p>
          </div>
        </div>
      )}
    </div>
  );
}

function RecordPanel({ rec, saved, onReRecord, onKeepOld }: {
  rec: ReturnType<typeof useRecorder>;
  saved: Extract<Gratitude, { kind: 'audio' }> | null;
  onReRecord: () => void;
  onKeepOld?: () => void;
}) {
  if (!recordingSupported()) {
    return <p className="py-10 text-center text-muted">הדפדפן הזה אינו תומך בהקלטה. אפשר לכתוב את ההודיה במקום.</p>;
  }
  if (saved) {
    return (
      <div className="animate-fade flex flex-1 flex-col justify-center gap-6 pb-10">
        <p className="text-caption text-muted">ההודיה הקולית שלך</p>
        <AudioPlayer audioId={saved.audioId} durationMs={saved.durationMs} />
        <button className="btn-text self-start" onClick={onReRecord}><IconRedo size={18} /> הקלטה מחדש</button>
      </div>
    );
  }
  if (rec.state === 'recorded' && rec.blob) {
    return (
      <div className="animate-fade flex flex-1 flex-col justify-center gap-6 pb-10">
        <p className="text-caption text-muted">אפשר להאזין לפני השמירה</p>
        <AudioPlayer blob={rec.blob} durationMs={rec.duration} seed={String(rec.duration)} />
        <button className="btn-text self-start" onClick={rec.reset}><IconRedo size={18} /> מחיקה והקלטה מחדש</button>
      </div>
    );
  }
  const recording = rec.state === 'recording';
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-5 py-4">
      <div className="h-14 w-full">{recording && <LiveWaveform analyser={rec.analyser} active={recording} />}</div>
      <p className="h-10 text-[2rem] font-light tabular-nums text-charcoal" aria-live="off">
        {recording ? formatDuration(rec.elapsed) : ''}
      </p>
      <button
        onClick={recording ? rec.stop : rec.start}
        disabled={rec.state === 'requesting'}
        aria-label={recording ? 'עצירת ההקלטה' : 'התחלת הקלטה'}
        className={`relative grid h-20 w-20 place-items-center rounded-full transition duration-300 active:scale-95 ${
          recording ? 'bg-olive text-ivory' : 'border border-gold/60 bg-ivory text-olive shadow-quiet'}`}>
        {recording && <span className="absolute -inset-2 rounded-full border border-gold/40 breathe" />}
        {recording ? <IconStop size={30} /> : <IconMic size={30} />}
      </button>
      <p className="text-caption text-muted" aria-live="polite">
        {rec.state === 'requesting' ? 'מבקשים גישה למיקרופון…' : recording ? 'מקליטים. לחיצה נוספת לסיום' : 'לוחצים ומדברים מהלב'}
      </p>
      {rec.error && <p role="alert" className="max-w-xs rounded-md bg-cream px-4 py-3 text-center text-caption text-charcoal">{rec.error}</p>}
      {onKeepOld && !recording && <button className="btn-text" onClick={onKeepOld}>ביטול, להשאיר את ההקלטה הקודמת</button>}
    </div>
  );
}
