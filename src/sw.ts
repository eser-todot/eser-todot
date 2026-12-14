/// <reference lib="webworker" />
import { precacheAndRoute, cleanupOutdatedCaches } from 'workbox-precaching';
import { claimReminderIfDue, notificationOptions, pickBody, REMINDER_TAG, REMINDER_TITLE } from './lib/reminder-core';
import { getSettings } from './lib/db';

declare const self: ServiceWorkerGlobalScope & { __WB_MANIFEST: Array<{ url: string; revision: string | null }> };

cleanupOutdatedCaches();
precacheAndRoute(self.__WB_MANIFEST);

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

const base = new URL(self.registration.scope).pathname;

async function maybeNotify() {
  const body = await claimReminderIfDue();
  if (body) await self.registration.showNotification(REMINDER_TITLE, notificationOptions(body, base));
}

// Periodic Background Sync (Chrome/Android, installed app): the browser wakes us roughly hourly-to-daily.
self.addEventListener('periodicsync', (e: Event) => {
  const ev = e as Event & { tag: string; waitUntil: (p: Promise<unknown>) => void };
  if (ev.tag === REMINDER_TAG) ev.waitUntil(maybeNotify());
});

self.addEventListener('message', (e) => {
  if (e.data?.type === 'CHECK_REMINDER') e.waitUntil(maybeNotify());
  if (e.data?.type === 'TEST_REMINDER') {
    e.waitUntil(getSettings().then((st) => self.registration.showNotification(REMINDER_TITLE, notificationOptions(pickBody(st.reminderMessage ?? 0), base))));
  }
});

self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const url = new URL(e.notification.data?.url ?? base, self.location.origin).href;
  e.waitUntil(
    (async () => {
      const all = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      for (const c of all) {
        if ('focus' in c) {
          await (c as WindowClient).navigate?.(url).catch(() => {});
          return (c as WindowClient).focus();
        }
      }
      return self.clients.openWindow(url);
    })(),
  );
});
