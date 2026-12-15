import { type AudioRecord, type Day, getAllAudio, getAllDays, getSettings, putAudio, putDay, putSettings, getDay, filledCount } from './db';
import { gregorianLong, hebrewDate, formatDuration } from './date';

interface BackupFile {
  app: 'eser-todot';
  version: 1;
  exportedAt: string;
  days: Day[];
  audio: { id: string; mime: string; createdAt: number; data: string }[];
  settings: unknown;
}

const blobToBase64 = (b: Blob) =>
  new Promise<string>((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(String(r.result).split(',')[1] ?? '');
    r.onerror = () => rej(r.error);
    r.readAsDataURL(b);
  });

function base64ToBlob(data: string, mime: string) {
  const bin = atob(data);
  const arr = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
  return new Blob([arr], { type: mime });
}

const stamp = () => new Date().toISOString().slice(0, 10);

export async function buildBackup(): Promise<File> {
  const [days, audio, settings] = await Promise.all([getAllDays(), getAllAudio(), getSettings()]);
  const out: BackupFile = {
    app: 'eser-todot',
    version: 1,
    exportedAt: new Date().toISOString(),
    days,
    audio: await Promise.all(audio.map(async (a) => ({ id: a.id, mime: a.mime, createdAt: a.createdAt, data: await blobToBase64(a.blob) }))),
    settings,
  };
  return new File([JSON.stringify(out)], `eser-todot-backup-${stamp()}.json`, { type: 'application/json' });
}

export async function buildTextJournal(): Promise<File> {
  const days = (await getAllDays()).filter((d) => filledCount(d) > 0).sort((a, b) => a.date.localeCompare(b.date));
  const lines: string[] = ['עשר תודות לה׳ — יומן התודות שלי', ''];
  for (const d of days) {
    lines.push(`${gregorianLong(d.date)} · ${hebrewDate(d.date)}`);
    d.items.forEach((it, i) => {
      if (!it) return;
      lines.push(`  ${i + 1}. ${it.kind === 'text' ? it.text : `[הקלטה קולית · ${formatDuration(it.durationMs)}]`}`);
    });
    lines.push('');
  }
  return new File(['﻿' + lines.join('\n')], `eser-todot-journal-${stamp()}.txt`, { type: 'text/plain;charset=utf-8' });
}

export function downloadFile(f: File) {
  const url = URL.createObjectURL(f);
  const a = document.createElement('a');
  a.href = url;
  a.download = f.name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export async function shareFile(f: File) {
  const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
  if (nav.canShare?.({ files: [f] })) {
    await navigator.share({ files: [f], title: f.name });
    return true;
  }
  return false;
}

export const canShareFiles = () => {
  try {
    const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
    return !!nav.canShare?.({ files: [new File(['x'], 'x.json', { type: 'application/json' })] });
  } catch {
    return false;
  }
};

export async function importBackup(file: File) {
  const data = JSON.parse(await file.text()) as BackupFile;
  if (data?.app !== 'eser-todot' || !Array.isArray(data.days)) throw new Error('הקובץ אינו גיבוי של עשר תודות לה׳.');
  for (const a of data.audio ?? []) {
    const rec: AudioRecord = { id: a.id, mime: a.mime, createdAt: a.createdAt, blob: base64ToBlob(a.data, a.mime) };
    await putAudio(rec);
  }
  let added = 0;
  for (const d of data.days) {
    const existing = await getDay(d.date);
    if (!existing || filledCount(d) >= filledCount(existing)) {
      await putDay(d);
      added++;
    }
  }
  if (data.settings && typeof data.settings === 'object') {
    const cur = await getSettings();
    await putSettings({ ...cur, ...(data.settings as object), lastReminderDate: cur.lastReminderDate });
  }
  return { days: added, audio: data.audio?.length ?? 0 };
}
