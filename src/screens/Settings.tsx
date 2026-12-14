import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useData } from '../lib/store';
import { clearAll } from '../lib/db';
import {
  buildICS, getSupport, googleCalendarUrl, registerPeriodic, requestPermission, scheduleInPage,
  sendTestNotification, unregisterPeriodic, type Support,
} from '../lib/reminder';
import { buildBackup, buildTextJournal, canShareFiles, downloadFile, importBackup, shareFile } from '../lib/backup';
import { useInstallPrompt } from '../lib/install';
import { BottomNav, Ornament, Toggle, useToast } from '../components/ui';
import { IconBell, IconCalendar, IconDownload, IconLock, IconPhone, IconUpload } from '../components/icons';

const appUrl = () => location.origin + location.pathname;

export default function Settings() {
  const { settings, updateSettings, reload } = useData();
  const toast = useToast();
  const [support, setSupport] = useState<Support | null>(null);
  const [persisted, setPersisted] = useState<boolean | null>(null);
  const [usage, setUsage] = useState('');
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const install = useInstallPrompt();

  const refresh = async () => {
    setSupport(await getSupport());
    setPersisted((await navigator.storage?.persisted?.()) ?? null);
    const est = await navigator.storage?.estimate?.();
    if (est?.usage != null) setUsage(`${(est.usage / 1024 / 1024).toFixed(1)} MB`);
  };
  useEffect(() => { refresh(); }, []);

  const toggleReminder = async (on: boolean) => {
    if (on) {
      const p = await requestPermission();
      if (p === 'denied') {
        toast('ההתראות חסומות בדפדפן');
      }
      await updateSettings({ reminderEnabled: true });
      const ok = await registerPeriodic();
      scheduleInPage(true, settings.reminderTime);
      if (p === 'granted') toast(ok ? 'התזכורת היומית הופעלה' : 'התזכורת הופעלה');
    } else {
      await updateSettings({ reminderEnabled: false });
      await unregisterPeriodic();
      scheduleInPage(false, settings.reminderTime);
      toast('התזכורת כובתה');
    }
    refresh();
  };

  const setTime = async (t: string) => {
    if (!/^\d{2}:\d{2}$/.test(t)) return;
    // Changing the time re-arms tonight's reminder.
    await updateSettings({ reminderTime: t, lastReminderDate: undefined });
    scheduleInPage(settings.reminderEnabled, t);
  };

  const exportBackup = async (share: boolean) => {
    setBusy(true);
    try {
      const f = await buildBackup();
      if (share && (await shareFile(f).catch(() => false))) return;
      downloadFile(f);
      toast('קובץ הגיבוי נשמר');
    } finally {
      setBusy(false);
    }
  };

  const onImport = async (file?: File) => {
    if (!file) return;
    setBusy(true);
    try {
      const r = await importBackup(file);
      await reload();
      toast(`שוחזרו ${r.days} ימים`);
    } catch (e) {
      toast((e as Error).message || 'הקובץ לא נקרא');
    } finally {
      setBusy(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const wipe = async () => {
    if (!window.confirm('למחוק את כל התודות וההקלטות מהמכשיר? לא ניתן לשחזר בלי קובץ גיבוי.')) return;
    if (!window.confirm('בטוח? זו מחיקה סופית.')) return;
    await clearAll();
    Object.keys(localStorage).filter((k) => k.startsWith('eser-todot:')).forEach((k) => localStorage.removeItem(k));
    await reload();
    toast('כל הנתונים נמחקו');
  };

  const perm = support?.permission;

  return (
    <div className="pb-28">
      <main className="mx-auto max-w-xl px-5 pt-[max(env(safe-area-inset-top),20px)]">
        <header className="pt-6 text-center">
          <h1 className="font-serif text-[34px] text-ink">הגדרות</h1>
          <Ornament className="mt-4" />
        </header>

        {/* Reminder */}
        <Section icon={<IconBell />} title="תזכורת יומית">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="font-semibold text-ink">להזכיר לי כל ערב</p>
              <p className="text-[13.5px] text-ink-faint">„הגיע הזמן לעצור לרגע ולהודות…”</p>
            </div>
            <Toggle checked={settings.reminderEnabled} onChange={toggleReminder} label="תזכורת יומית" />
          </div>

          <label className={`mt-5 flex items-center justify-between gap-4 rounded-2xl bg-sand-100/70 px-4 py-3 transition ${settings.reminderEnabled ? '' : 'opacity-50'}`}>
            <span className="font-semibold text-ink-soft">שעת התזכורת</span>
            <input
              type="time"
              value={settings.reminderTime}
              onChange={(e) => setTime(e.target.value)}
              disabled={!settings.reminderEnabled}
              className="rounded-xl bg-paper px-3 py-2 font-serif text-2xl tabular-nums text-ink ring-1 ring-sand-200 focus:outline-none focus:ring-gold-400"
              dir="ltr"
            />
          </label>

          {settings.reminderEnabled && (
            <div className="mt-4 space-y-3 text-[14px] leading-relaxed text-ink-soft">
              <StatusLine ok={perm === 'granted'}>
                {perm === 'granted' ? 'הרשאת התראות ניתנה' : perm === 'denied'
                  ? 'ההתראות חסומות. כדי לאפשר: הגדרות הדפדפן ← הגדרות אתר ← התראות ← אישור לאתר זה.'
                  : perm === 'unsupported' ? 'הדפדפן הזה אינו תומך בהתראות.' : 'נדרשת הרשאת התראות — יש להפעיל שוב את המתג כדי לאשר.'}
              </StatusLine>
              {perm === 'granted' && (
                <StatusLine ok={!!support?.standalone && !!support?.periodicSync}>
                  {support?.standalone && support?.periodicSync
                    ? 'האפליקציה מותקנת ותוכל לבדוק ברקע גם כשהיא סגורה.'
                    : 'כדי שהתזכורת תגיע גם כשהאפליקציה סגורה — יש להתקין אותה למסך הבית (הסבר למטה).'}
                </StatusLine>
              )}
              {perm === 'granted' && (
                <button className="btn-ghost w-full text-[15px]" onClick={async () => { const ok = await sendTestNotification(); toast(ok ? 'נשלחה התראת ניסיון' : 'לא ניתן לשלוח כרגע'); }}>
                  <IconBell size={18} /> שליחת התראת ניסיון
                </button>
              )}
            </div>
          )}

          <details className="mt-5 rounded-2xl bg-gold-300/15 px-4 py-3 text-[14px] leading-relaxed text-ink-soft open:pb-4">
            <summary className="cursor-pointer font-semibold text-gold-600">חשוב לדעת על תזכורות באפליקציית רשת</summary>
            <p className="mt-2">
              דפדפנים אינם מאפשרים לאפליקציית רשת לתזמן התראה לשעה מדויקת כשהיא סגורה לגמרי. לכן התזכורת פועלת בשתי דרכים:
            </p>
            <ul className="mt-2 list-disc space-y-1 ps-5">
              <li><b>כשהאפליקציה פתוחה או ברקע</b> — ההתראה תופיע בדיוק בשעה שבחרת.</li>
              <li><b>כשהיא סגורה (Chrome באנדרואיד, אחרי התקנה)</b> — הדפדפן מעיר את האפליקציה מעת לעת, וההתראה תופיע בבדיקה הראשונה אחרי השעה. ייתכן עיכוב, תלוי בשימוש ובמצב הסוללה.</li>
            </ul>
            <p className="mt-2">לתזכורת מדויקת ב־100%, מומלץ להוסיף גם אירוע חוזר ביומן של הטלפון — בלחיצה אחת:</p>
            <div className="mt-3 grid gap-2">
              <a className="btn-sage text-[15px]" href={googleCalendarUrl(settings.reminderTime, appUrl())} target="_blank" rel="noopener noreferrer">
                <IconCalendar size={18} /> הוספה ליומן Google
              </a>
              <button className="btn-ghost text-[15px]" onClick={() => downloadFile(new File([buildICS(settings.reminderTime, appUrl())], 'eser-todot-reminder.ics', { type: 'text/calendar' }))}>
                <IconDownload size={18} /> קובץ יומן (‎.ics) לכל יומן אחר
              </button>
            </div>
            <p className="mt-2 text-[12.5px] text-ink-faint">האירוע כולל רק את הכותרת „עשר תודות לה׳” וקישור לאפליקציה — אף הודיה לא נשלחת.</p>
          </details>
        </Section>

        {/* Install */}
        <Section icon={<IconPhone />} title="התקנה בטלפון">
          {support?.standalone ? (
            <StatusLine ok>האפליקציה מותקנת במסך הבית 🤍</StatusLine>
          ) : install.available ? (
            <button className="btn-primary w-full" onClick={async () => { if (await install.prompt()) toast('האפליקציה הותקנה'); refresh(); }}>
              התקנה למסך הבית
            </button>
          ) : (
            <div className="space-y-2 text-[14.5px] leading-relaxed text-ink-soft">
              <p><b>אנדרואיד (Chrome):</b> תפריט ⋮ ← „הוספה למסך הבית” / „התקנת אפליקציה”.</p>
              <p><b>אייפון (Safari):</b> כפתור השיתוף ← „הוספה למסך הבית”.</p>
            </div>
          )}
        </Section>

        {/* Data */}
        <Section icon={<IconLock />} title="פרטיות וגיבוי">
          <p className="text-[14.5px] leading-relaxed text-ink-soft">
            כל ההודיות וההקלטות נשמרות <b>רק במכשיר הזה</b>, ואינן נשלחות לשום שרת. כדי שלא יאבדו (למשל בהחלפת טלפון או בניקוי נתוני הדפדפן) — מומלץ לשמור גיבוי מדי פעם.
          </p>
          <div className="mt-3 flex flex-wrap gap-2 text-[13px]">
            <span className="chip">{persisted ? '✓ אחסון קבוע מאושר' : 'אחסון רגיל'}</span>
            {usage && <span className="chip">נפח בשימוש: {usage}</span>}
          </div>
          <div className="mt-4 grid gap-2">
            <button disabled={busy} className="btn-sage text-[15px]" onClick={() => exportBackup(false)}>
              <IconDownload size={18} /> שמירת קובץ גיבוי מלא (כולל הקלטות)
            </button>
            {canShareFiles() && (
              <button disabled={busy} className="btn-ghost text-[15px]" onClick={() => exportBackup(true)}>
                <IconUpload size={18} /> שליחת הגיבוי לדרייב / למייל שלי
              </button>
            )}
            <button disabled={busy} className="btn-ghost text-[15px]" onClick={async () => downloadFile(await buildTextJournal())}>
              <IconDownload size={18} /> ייצוא היומן כקובץ טקסט לקריאה
            </button>
            <button disabled={busy} className="btn-ghost text-[15px]" onClick={() => fileRef.current?.click()}>
              <IconUpload size={18} /> שחזור מקובץ גיבוי
            </button>
            <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={(e) => onImport(e.target.files?.[0])} />
          </div>
          <button className="mt-5 w-full text-center text-[13.5px] text-ink-faint underline underline-offset-4" onClick={wipe}>
            מחיקת כל הנתונים מהמכשיר
          </button>
        </Section>

        <p className="mt-10 text-center font-serif text-[15px] text-ink-faint">„טוֹב לְהֹדוֹת לַה׳ וּלְזַמֵּר לְשִׁמְךָ עֶלְיוֹן”</p>
        <p className="mt-2 text-center text-[12px] text-ink-faint">יום ההודיה מתחלף ב־04:00 לפנות בוקר, כך שהודיות אחרי חצות נחשבות לערב שעבר.</p>
      </main>
      <BottomNav active="settings" />
    </div>
  );
}

function Section({ icon, title, children }: { icon: ReactNode; title: string; children: ReactNode }) {
  return (
    <section className="card animate-fade-up mt-6 p-5">
      <h2 className="mb-4 flex items-center gap-2.5 font-serif text-[21px] text-ink">
        <span className="grid h-9 w-9 place-items-center rounded-xl bg-gold-300/25 text-gold-600">{icon}</span>
        {title}
      </h2>
      {children}
    </section>
  );
}

function StatusLine({ ok, children }: { ok: boolean; children: ReactNode }) {
  return (
    <p className="flex items-start gap-2">
      <span className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${ok ? 'bg-sage-500' : 'bg-gold-400'}`} />
      <span>{children}</span>
    </p>
  );
}
