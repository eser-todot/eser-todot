import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  type Day, type Gratitude, type Settings, DEFAULT_SETTINGS, SLOTS,
  deleteAudio, emptyDay, getAllDays, getDay, getSettings, putDay, putSettings, filledCount,
} from './db';
import { todayKey } from './date';

interface Ctx {
  ready: boolean;
  error: string | null;
  today: string;
  day: Day;
  days: Day[]; // all days with at least one item, newest first
  settings: Settings;
  saveItem: (index: number, item: Gratitude) => Promise<{ justCompleted: boolean; day: Day }>;
  closeDay: () => Promise<void>;
  updateSettings: (patch: Partial<Settings>) => Promise<void>;
  reload: () => Promise<void>;
}

const DataContext = createContext<Ctx | null>(null);

export function DataProvider({ children }: { children: ReactNode }) {
  const [today, setToday] = useState(todayKey());
  const [day, setDay] = useState<Day>(() => emptyDay(todayKey()));
  const [days, setDays] = useState<Day[]>([]);
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const dayRef = useRef(day);
  dayRef.current = day;

  const reload = useCallback(async () => {
    const t = todayKey();
    setToday(t);
    try {
      const [d, all, s] = await Promise.all([getDay(t), getAllDays(), getSettings()]);
      setDay(d ?? emptyDay(t));
      setDays(all.filter((x) => filledCount(x) > 0).sort((a, b) => b.date.localeCompare(a.date)));
      setSettings(s);
      setError(null);
    } catch (e) {
      console.error(e);
      setError('לא הצלחנו לפתוח את האחסון במכשיר. ייתכן שהדפדפן במצב גלישה פרטית או שהאחסון מלא.');
    }
    setReady(true);
  }, []);

  useEffect(() => {
    reload();
    // Ask the browser to keep our data even under storage pressure.
    navigator.storage?.persist?.().catch(() => {});
    const onVis = () => document.visibilityState === 'visible' && todayKey() !== today && reload();
    document.addEventListener('visibilitychange', onVis);
    const iv = setInterval(() => todayKey() !== today && reload(), 60_000);
    return () => {
      document.removeEventListener('visibilitychange', onVis);
      clearInterval(iv);
    };
  }, [reload, today]);

  const saveItem = useCallback(async (index: number, item: Gratitude) => {
    const t = todayKey();
    const base = t === dayRef.current.date ? dayRef.current : (await getDay(t)) ?? emptyDay(t);
    const prev = base.items[index];
    const items = [...base.items];
    while (items.length < SLOTS) items.push(null);
    items[index] = item;
    const next: Day = { ...base, items };
    const justCompleted = !base.completedAt && filledCount(next) === SLOTS;
    if (justCompleted) next.completedAt = Date.now();
    await putDay(next);
    // Replacing a recording? remove the old audio so storage stays clean.
    if (prev?.kind === 'audio' && !(item.kind === 'audio' && item.audioId === prev.audioId)) {
      await deleteAudio(prev.audioId).catch(() => {});
    }
    setDay(next);
    setDays((all) => [next, ...all.filter((d) => d.date !== next.date)].sort((a, b) => b.date.localeCompare(a.date)));
    return { justCompleted, day: next };
  }, []);

  const closeDay = useCallback(async () => {
    const next = { ...dayRef.current, closedAt: Date.now() };
    await putDay(next);
    setDay(next);
  }, []);

  const updateSettings = useCallback(async (patch: Partial<Settings>) => {
    const next = { ...(await getSettings()), ...patch };
    await putSettings(next);
    setSettings(next);
  }, []);

  const value = useMemo(
    () => ({ ready, error, today, day, days, settings, saveItem, closeDay, updateSettings, reload }),
    [ready, error, today, day, days, settings, saveItem, closeDay, updateSettings, reload],
  );
  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}

export function useData() {
  const c = useContext(DataContext);
  if (!c) throw new Error('useData outside provider');
  return c;
}

export function computeStats(days: Day[], today: string) {
  const complete = new Set(days.filter((d) => filledCount(d) === SLOTS).map((d) => d.date));
  const total = days.reduce((n, d) => n + filledCount(d), 0);
  // Current streak: consecutive complete days ending today, or ending yesterday (tonight is still open).
  const step = (k: string) => {
    const d = new Date(k + 'T12:00:00');
    d.setDate(d.getDate() - 1);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  };
  let cursor = complete.has(today) ? today : step(today);
  let streak = 0;
  while (complete.has(cursor)) {
    streak++;
    cursor = step(cursor);
  }
  let best = 0;
  let run = 0;
  let prev = '';
  for (const k of [...complete].sort()) {
    run = prev && step(k) === prev ? run + 1 : 1;
    best = Math.max(best, run);
    prev = k;
  }
  return { completeDays: complete.size, total, streak, best };
}
