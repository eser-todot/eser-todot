// Shared by the page and the service worker.
import { DAY_START_HOUR, keyOf, todayKey } from './date';
import { SLOTS, getDay, getSettings, putSettings } from './db';

export const REMINDER_TAG = 'daily-reminder';
export const REMINDER_TITLE = 'עשר תודות לה׳';
export const REMINDER_BODIES = [
  'הגיע הזמן לעצור לרגע ולהודות על עשר הטובות של היום.',
  'עשר דקות לעצמך ולה׳. התודות שלך מחכות לך.',
  'מה היה טוב היום? רגע של שקט לפני סוף היום.',
  'עוצרים. מתבוננים. מודים.',
];

export const pickBody = (choice: number) =>
  choice >= 0 && choice < REMINDER_BODIES.length ? REMINDER_BODIES[choice] : REMINDER_BODIES[Math.floor(Math.random() * REMINDER_BODIES.length)];

/** The moment the reminder is due for a given logical day. */
export function reminderMoment(dayKey: string, time: string) {
  const [h, m] = time.split(':').map(Number);
  const [y, mo, d] = dayKey.split('-').map(Number);
  const dt = new Date(y, mo - 1, d, h, m, 0, 0);
  if (h < DAY_START_HOUR) dt.setDate(dt.getDate() + 1); // e.g. 00:30 belongs to the evening before
  return dt;
}

/** Milliseconds until the next due reminder (from now). */
export function msUntilNext(time: string, now = new Date()) {
  let k = todayKey(now);
  let t = reminderMoment(k, time);
  if (t.getTime() <= now.getTime()) {
    const d = new Date(k + 'T12:00:00');
    d.setDate(d.getDate() + 1);
    k = keyOf(d);
    t = reminderMoment(k, time);
  }
  return t.getTime() - now.getTime();
}

/** Decide whether a reminder should be shown right now and, if so, record it. Returns body text or null. */
export async function claimReminderIfDue(now = new Date()): Promise<string | null> {
  const s = await getSettings();
  if (!s.reminderEnabled) return null;
  const k = todayKey(now);
  if (s.lastReminderDate === k) return null;
  if (now.getTime() < reminderMoment(k, s.reminderTime).getTime()) return null;
  const day = await getDay(k);
  if (day && day.items.filter(Boolean).length >= SLOTS) return null; // already done tonight
  await putSettings({ ...s, lastReminderDate: k });
  return pickBody(s.reminderMessage ?? 0);
}

export function notificationOptions(body: string, base: string): NotificationOptions {
  return {
    body,
    tag: REMINDER_TAG,
    icon: base + 'icons/icon-192.png',
    badge: base + 'icons/badge-96.png',
    lang: 'he',
    dir: 'rtl',
    data: { url: base + '#/flow' },
  } as NotificationOptions;
}
