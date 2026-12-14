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
  const [blob, setBlob] = useState<Blob | null>(null);
  const [duration, setDuration] = useState(0);
  /** Live analyser for the waveform; read directly by the canvas, no React re-renders per frame. */
  const analyser = useRef<AnalyserNode | null>(null);
  const rec = useRef<MediaRecorder | null>(null);
  const stream = useRef<MediaStream | null>(null);
  const chunks = useRef<Blob[]>([]);
  const startedAt = useRef(0);
  const tick = useRef<number | undefined>(undefined);
  const ctx = useRef<AudioContext | null>(null);

  const cleanup = useCallback(() => {
    clearInterval(tick.current);
    stream.current?.getTracks().forEach((t) => t.stop());
    stream.current = null;
    ctx.current?.close().catch(() => {});
    ctx.current = null;
    analyser.current = null;
  }, []);

  useEffect(() => () => {
    if (rec.current && rec.current.state !== 'inactive') {
      rec.current.onstop = null;
      rec.current.stop();
    }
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
      try {
        const ac = new AudioContext();
        ctx.current = ac;
        const an = ac.createAnalyser();
        an.fftSize = 512;
        an.smoothingTimeConstant = 0.82;
        ac.createMediaStreamSource(s).connect(an);
        analyser.current = an;
      } catch {
        /* waveform is optional */
      }
      startedAt.current = Date.now();
      setElapsed(0);
      tick.current = window.setInterval(() => {
        const el = Date.now() - startedAt.current;
        setElapsed(el);
        if (el >= MAX_MS) r.stop();
      }, 250);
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

  return { state, error, elapsed, blob, duration, start, stop, reset, analyser, maxMs: MAX_MS };
}
