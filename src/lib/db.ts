// Local, private persistence in IndexedDB. Nothing here ever leaves the device.

export const SLOTS = 10;

export type Gratitude =
  | { kind: 'text'; text: string; savedAt: number }
  | { kind: 'audio'; audioId: string; mime: string; durationMs: number; savedAt: number };

export interface Day {
  date: string; // logical day key YYYY-MM-DD
  items: (Gratitude | null)[];
  createdAt: number;
  completedAt?: number; // first time all 10 were filled
  closedAt?: number; // tapped "סיימתי להיום"
}

export interface AudioRecord {
  id: string;
  blob: Blob;
  mime: string;
  createdAt: number;
}

export interface Settings {
  reminderEnabled: boolean;
  reminderTime: string; // "HH:MM"
  lastReminderDate?: string; // day key of last reminder shown
  fontScale: number; // prayer reader
  reminderMessage: number; // index into REMINDER_BODIES, -1 = rotate
}

export const DEFAULT_SETTINGS: Settings = {
  reminderEnabled: false,
  reminderTime: '21:00',
  fontScale: 1,
  reminderMessage: 0,
};

const DB_NAME = 'eser-todot';
const DB_VERSION = 1;
let dbPromise: Promise<IDBDatabase> | null = null;

export function openDB(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains('days')) db.createObjectStore('days', { keyPath: 'date' });
      if (!db.objectStoreNames.contains('audio')) db.createObjectStore('audio', { keyPath: 'id' });
      if (!db.objectStoreNames.contains('kv')) db.createObjectStore('kv');
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => {
      dbPromise = null;
      reject(req.error);
    };
  });
  return dbPromise;
}

function tx<T>(store: string, mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T> | void): Promise<T> {
  return openDB().then(
    (db) =>
      new Promise<T>((resolve, reject) => {
        const t = db.transaction(store, mode);
        const s = t.objectStore(store);
        const r = fn(s);
        let result: T;
        if (r) r.onsuccess = () => (result = r.result);
        t.oncomplete = () => resolve(result);
        t.onerror = () => reject(t.error);
        t.onabort = () => reject(t.error);
      }),
  );
}

export function emptyDay(date: string): Day {
  return { date, items: Array(SLOTS).fill(null), createdAt: Date.now() };
}

export const getDay = (date: string) => tx<Day | undefined>('days', 'readonly', (s) => s.get(date));
export const putDay = (day: Day) => tx<IDBValidKey>('days', 'readwrite', (s) => s.put(day));
export const deleteDay = (date: string) => tx<undefined>('days', 'readwrite', (s) => s.delete(date));
export const getAllDays = () => tx<Day[]>('days', 'readonly', (s) => s.getAll());

export const getAudio = (id: string) => tx<AudioRecord | undefined>('audio', 'readonly', (s) => s.get(id));
export const putAudio = (rec: AudioRecord) => tx<IDBValidKey>('audio', 'readwrite', (s) => s.put(rec));
export const deleteAudio = (id: string) => tx<undefined>('audio', 'readwrite', (s) => s.delete(id));
export const getAllAudio = () => tx<AudioRecord[]>('audio', 'readonly', (s) => s.getAll());

export async function getSettings(): Promise<Settings> {
  const v = await tx<Partial<Settings> | undefined>('kv', 'readonly', (s) => s.get('settings'));
  return { ...DEFAULT_SETTINGS, ...(v ?? {}) };
}
export const putSettings = (v: Settings) => tx<IDBValidKey>('kv', 'readwrite', (s) => s.put(v, 'settings'));

export async function clearAll() {
  await tx('days', 'readwrite', (s) => s.clear());
  await tx('audio', 'readwrite', (s) => s.clear());
  await tx('kv', 'readwrite', (s) => s.clear());
}

export function uid() {
  return (crypto.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`);
}

export const filledCount = (d?: Day | null) => (d ? d.items.filter(Boolean).length : 0);
export const firstEmpty = (d: Day | null | undefined, from = 0) => {
  if (!d) return 0;
  for (let k = 0; k < SLOTS; k++) {
    const i = (from + k) % SLOTS;
    if (!d.items[i]) return i;
  }
  return -1;
};
