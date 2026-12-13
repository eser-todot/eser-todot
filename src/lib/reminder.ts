// Page-side reminder management.
import { msUntilNext, REMINDER_TAG } from './reminder-core';

export type Support = {
  notifications: boolean;
  serviceWorker: boolean;
  periodicSync: boolean;
  permission: NotificationPermission | 'unsupported';
  standalone: boolean;
  ios: boolean;
};

export function isStandalone() {
  return window.matchMedia?.('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
}

export async function getSupport(): Promise<Support> {
  const notifications = 'Notification' in window;
  const serviceWorker = 'serviceWorker' in navigator;
  let periodicSync = false;
  if (serviceWorker) {
    const reg = await navigator.serviceWorker.getRegistration();
    periodicSync = !!reg && 'periodicSync' in reg;
  }
  return {
    notifications,
    serviceWorker,
    periodicSync,
    permission: notifications ? Notification.permission : 'unsupported',
    standalone: isStandalone(),
    ios: /iphone|ipad|ipod/i.test(navigator.userAgent),
  };
}

export async function requestPermission(): Promise<NotificationPermission | 'unsupported'> {
  if (!('Notification' in window)) return 'unsupported';
  if (Notification.permission !== 'default') return Notification.permission;
  return Notification.requestPermission();
}

/** Ask the browser to wake the service worker periodically. Returns true if registered. */
export async function registerPeriodic(): Promise<boolean> {
  try {
    const reg = (await navigator.serviceWorker?.ready) as ServiceWorkerRegistration & {
      periodicSync?: { register: (tag: string, o: { minInterval: number }) => Promise<void> };
    };
    if (!reg?.periodicSync) return false;
    const st = await navigator.permissions?.query({ name: 'periodic-background-sync' as PermissionName }).catch(() => null);
    if (st && st.state !== 'granted') return false;
    await reg.periodicSync.register(REMINDER_TAG, { minInterval: 60 * 60 * 1000 });
    return true;
  } catch {
    return false;
  }
}

export async function unregisterPeriodic() {
  try {
    const reg = (await navigator.serviceWorker?.ready) as ServiceWorkerRegistration & {
      periodicSync?: { unregister: (tag: string) => Promise<void> };
    };
    await reg?.periodicSync?.unregister(REMINDER_TAG);
  } catch {
    /* ignore */
  }
}

async function postToSW(msg: unknown) {
  const reg = await navigator.serviceWorker?.ready;
  reg?.active?.postMessage(msg);
  return !!reg?.active;
}

export const checkReminderNow = () => postToSW({ type: 'CHECK_REMINDER' });
export const sendTestNotification = () => postToSW({ type: 'TEST_REMINDER' });

let timer: number | undefined;
/** While the app is open (or kept in the background), fire exactly at the chosen time. */
export function scheduleInPage(enabled: boolean, time: string) {
  clearTimeout(timer);
  if (!enabled) return;
  const ms = msUntilNext(time);
  timer = window.setTimeout(() => {
    checkReminderNow();
    scheduleInPage(enabled, time);
  }, Math.min(ms + 500, 2 ** 31 - 1));
}

// ---------- Calendar fallback (the most reliable alarm on any phone) ----------

const APP_TEXT = 'עשר תודות לה׳';

export function buildICS(time: string, appUrl: string) {
  const [h, m] = time.split(':').map(Number);
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate(), h, m);
  const p = (n: number) => String(n).padStart(2, '0');
  const local = (d: Date) => `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}T${p(d.getHours())}${p(d.getMinutes())}00`;
  const end = new Date(start.getTime() + 10 * 60 * 1000);
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
  const desc = `עשר דקות לעצמך ולה׳. התודות שלך מחכות לך.\\n${appUrl}`;
  return [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Eser Todot//HE', 'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    `UID:eser-todot-daily-${stamp}@local`,
    `DTSTAMP:${stamp}`,
    `DTSTART:${local(start)}`,
    `DTEND:${local(end)}`,
    'RRULE:FREQ=DAILY',
    `SUMMARY:${APP_TEXT} 🤍`,
    `DESCRIPTION:${desc}`,
    `URL:${appUrl}`,
    'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${APP_TEXT}`, 'TRIGGER:PT0M', 'END:VALARM',
    'END:VEVENT', 'END:VCALENDAR', '',
  ].join('\r\n');
}

export function googleCalendarUrl(time: string, appUrl: string) {
  const [h, m] = time.split(':').map(Number);
  const now = new Date();
  const s = new Date(now.getFullYear(), now.getMonth(), now.getDate(), h, m);
  const e = new Date(s.getTime() + 10 * 60 * 1000);
  const p = (n: number) => String(n).padStart(2, '0');
  const f = (d: Date) => `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}T${p(d.getHours())}${p(d.getMinutes())}00`;
  const q = new URLSearchParams({
    action: 'TEMPLATE',
    text: `${APP_TEXT} 🤍`,
    dates: `${f(s)}/${f(e)}`,
    details: `עשר דקות לעצמך ולה׳. התודות שלך מחכות לך.\n${appUrl}`,
    recur: 'RRULE:FREQ=DAILY',
  });
  return `https://calendar.google.com/calendar/render?${q.toString()}`;
}
