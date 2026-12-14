import { useCallback, useEffect, useRef, useState } from 'react';

export type RecState = 'idle' | 'requesting' | 'recording' | 'recorded' | 'error';

const MAX_MS = 5 * 60 * 1000;

function pickMime() {
  if (typeof MediaRecorder === 'undefined') return '';
  const c = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus', 'audio/aac'];
  return c.find((m) => MediaRecorder.isTypeSupported?.(m)) ?? '';
}

export const recordingSupported = () =>
  typeof window !== 'undefined' && !!navigator.mediaDevices?.getUserMedia && typeof MediaRecorder !== 'undefined';

export function useRecorder() {
  const [state, setState] = useState<RecState>('idle');
  const [error, setError] = useState('');
  const [elapsed, setElapsed] = useState(0);
  const [level, setLevel] = useState(0);
  const [blob, setBlob] = useState<Blob | null>(null);
  const [duration, setDuration] = useState(0);
  const rec = useRef<MediaRecorder | null>(null);
  const stream = useRef<MediaStream | null>(null);
  const chunks = useRef<Blob[]>([]);
  const startedAt = useRef(0);
  const raf = useRef(0);
  const audioCtx = useRef<AudioContext | null>(null);

  const cleanup = useCallback(() => {
    cancelAnimationFrame(raf.current);
    stream.current?.getTracks().forEach((t) => t.stop());
    stream.current = null;
    audioCtx.current?.close().catch(() => {});
    audioCtx.current = null;
    setLevel(0);
  }, []);

  useEffect(() => () => {
    if (rec.current && rec.current.state !== 'inactive') rec.current.stop();
    cleanup();
  }, [cleanup]);

  const stop = useCallback(() => {
    if (rec.current && rec.current.state !== 'inactive') rec.current.stop();
  }, []);

  const start = useCallback(async () => {
    setError('');
    if (!recordingSupported()) {
      setError('הדפדפן הזה אינו תומך בהקלטה. אפשר לכתוב את ההודיה במקום.');
      setState('error');
      return;
    }
    setState('requesting');
    try {
      const s = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
      stream.current = s;
      const mime = pickMime();
      const r = mime ? new MediaRecorder(s, { mimeType: mime }) : new MediaRecorder(s);
      rec.current = r;
      chunks.current = [];
      r.ondataavailable = (e) => e.data.size && chunks.current.push(e.data);
      r.onstop = () => {
        const d = Date.now() - startedAt.current;
        const b = new Blob(chunks.current, { type: r.mimeType || mime || 'audio/webm' });
        cleanup();
        setBlob(b);
        setDuration(d);
        setState('recorded');
      };
      // Live level meter for a gentle visual response to the voice.
      try {
        const ctx = new AudioContext();
        audioCtx.current = ctx;
        const an = ctx.createAnalyser();
        an.fftSize = 256;
        ctx.createMediaStreamSource(s).connect(an);
        const buf = new Uint8Array(an.frequencyBinCount);
        const tick = () => {
          an.getByteTimeDomainData(buf);
          let sum = 0;
          for (const v of buf) sum += ((v - 128) / 128) ** 2;
          setLevel(Math.min(1, Math.sqrt(sum / buf.length) * 4));
          const el = Date.now() - startedAt.current;
          setElapsed(el);
          if (el >= MAX_MS) r.stop();
          raf.current = requestAnimationFrame(tick);
        };
        raf.current = requestAnimationFrame(tick);
      } catch {
        /* meter is optional */
      }
      startedAt.current = Date.now();
      setElapsed(0);
      r.start(250);
      setState('recording');
    } catch (e) {
      cleanup();
      const name = (e as DOMException)?.name;
      setError(
        name === 'NotAllowedError' || name === 'SecurityError'
          ? 'אין הרשאה למיקרופון. אפשר לאשר אותה בהגדרות האתר בדפדפן (סמל המנעול ליד הכתובת) ולנסות שוב.'
          : name === 'NotFoundError'
            ? 'לא נמצא מיקרופון במכשיר.'
            : 'לא הצלחנו להתחיל הקלטה. אפשר לנסות שוב בעוד רגע.',
      );
      setState('error');
    }
  }, [cleanup]);

  const reset = useCallback(() => {
    setBlob(null);
    setDuration(0);
    setElapsed(0);
    setError('');
    setState('idle');
  }, []);

  return { state, error, elapsed, level, blob, duration, start, stop, reset, maxMs: MAX_MS };
}
