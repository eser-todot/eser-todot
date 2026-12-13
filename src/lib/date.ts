// A "day" of gratitude starts at 04:00, so thanking after midnight still counts for the evening that just passed.
export const DAY_START_HOUR = 4;

const pad = (n: number) => String(n).padStart(2, '0');
export const keyOf = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

export function todayKey(now = new Date()) {
  const d = new Date(now);
  if (d.getHours() < DAY_START_HOUR) d.setDate(d.getDate() - 1);
  return keyOf(d);
}

export function parseKey(key: string) {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d, 12);
}

export function addDays(key: string, n: number) {
  const d = parseKey(key);
  d.setDate(d.getDate() + n);
  return keyOf(d);
}

const ONES = ['', 'א', 'ב', 'ג', 'ד', 'ה', 'ו', 'ז', 'ח', 'ט'];
const TENS = ['', 'י', 'כ', 'ל', 'מ', 'נ', 'ס', 'ע', 'פ', 'צ'];
const HUNDREDS = ['', 'ק', 'ר', 'ש', 'ת', 'תק', 'תר', 'תש', 'תת', 'תתק'];

export function gematria(n: number) {
  let s = HUNDREDS[Math.floor(n / 100) % 10] + TENS[Math.floor(n / 10) % 10] + ONES[n % 10];
  s = s.replace('יה', 'טו').replace('יו', 'טז');
  if (s.length === 1) return s + '׳';
  return s.slice(0, -1) + '״' + s.slice(-1);
}

export function hebrewDate(key: string) {
  try {
    const parts = new Intl.DateTimeFormat('he-u-ca-hebrew', { day: 'numeric', month: 'long', year: 'numeric' }).formatToParts(parseKey(key));
    const day = Number(parts.find((p) => p.type === 'day')?.value);
    const month = parts.find((p) => p.type === 'month')?.value ?? '';
    const year = Number(parts.find((p) => p.type === 'year')?.value);
    return `${gematria(day)} ב${month} ${gematria(year % 1000)}`;
  } catch {
    return '';
  }
}

export function gregorianLong(key: string) {
  return new Intl.DateTimeFormat('he-IL', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(parseKey(key));
}
export function gregorianShort(key: string) {
  return new Intl.DateTimeFormat('he-IL', { weekday: 'short', day: 'numeric', month: 'long' }).format(parseKey(key));
}
export function monthLabel(key: string) {
  return new Intl.DateTimeFormat('he-IL', { month: 'long', year: 'numeric' }).format(parseKey(key));
}

export function formatDuration(ms: number) {
  const s = Math.max(0, Math.round(ms / 1000));
  return `${Math.floor(s / 60)}:${pad(s % 60)}`;
}
