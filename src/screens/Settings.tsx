import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useData } from '../lib/store';
import { go } from '../lib/router';
import { clearAll } from '../lib/db';
import { REMINDER_BODIES } from '../lib/reminder-core';
import {
  buildICS, getSupport, googleCalendarUrl, registerPeriodic, requestPermission, scheduleInPage,
  sendTestNotification, unregisterPeriodic, type Support,
} from '../lib/reminder';
import { buildBackup, buildTextJournal, canShareFiles, downloadFile, importBackup, shareFile } from '../lib/backup';
import { useInstallPrompt } from '../lib/install';
import { Page, PageTitle, Toggle, useConfirm, useToast } from '../components/ui';
import { IconAccessibility, IconBell, IconCalendar, IconCheck, IconChevron, IconDownload, IconInfo, IconLock, IconPhone, IconShare, IconText, IconTrash, IconUpload } from '../components/icons';

const appUrl = () => location.origin + location.pathname;
const VERSION = '2.0';

export default function Settings() {
  const { settings, updateSettings, reload } = useData();
  const toast = useToast();
  const confirm = useConfirm();
  const [support, setSupport] = useState<Support | null>(null);
  const [persisted, setPersisted] = useState<boolean | null>(null);
  const [usage, setUsage] = useState('');
  const [busy, setBusy] = useState(false);
  const [about, setAbout] = useState(false);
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
      await updateSettings({ reminderEnabled: true });
      await registerPeriodic();
      scheduleInPage(true, settings.reminderTime);
      toast(p === 'granted' ? 'התזכורת היומית הופעלה' : 'התזכורת הופעלה, אך ההתראות חסומות');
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
    await updateSettings({ reminderTime: t, lastReminderDate: undefined });
    scheduleInPage(settings.reminderEnabled, t);
  };

  const exportBackup = async (share: boolean) => {
    setBusy(true);
    try {
      const f = await buildBackup();
      if (share && (await shareFile(f).catch(() => false))) return;
      downloadFile(f);
      toast('קובץ הגיבוי נשמר בהורדות');
    } catch {
      toast('הגיבוי לא הצליח. אפשר לנסות שוב.');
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
      toast(r.days === 1 ? 'שוחזר יום אחד' : `שוחזרו ${r.days} ימים`);
    } catch (e) {
      toast((e as Error).message || 'לא הצלחנו לקרוא את הקובץ');
    } finally {
      setBusy(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const wipe = async () => {
    const ok = await confirm({
      title: 'למחוק את כל היומן?',
      body: 'כל ההודיות וההקלטות יימחקו מהמכשיר הזה. בלי קובץ גיבוי לא ניתן יהיה לשחזר אותן.',
      confirm: 'מחיקה סופית', cancel: 'לא, להשאיר', danger: true,
    });
    if (!ok) return;
    await clearAll();
    Object.keys(localStorage).filter((k) => k.startsWith('eser-todot:')).forEach((k) => localStorage.removeItem(k));
    await reload();
    toast('היומן נמחק מהמכשיר');
  };

  const perm = support?.permission;
  const on = settings.reminderEnabled;
  const choice = settings.reminderMessage ?? 0;

  return (
    <Page tab="settings">
      <PageTitle title="הגדרות" />

      <Group>
        <Row icon={<IconAccessibility />} title="נגישות" detail="גודל טקסט, ניגודיות, אנימציות והצהרת נגישות" onClick={() => go('accessibility')} chevron />
      </Group>

      {/* ---------------- Reminder ---------------- */}
      <Group label="תזכורת ערב">
        <Row icon={<IconBell />} title="תזכורת יומית" detail={on ? 'פעילה' : 'כבויה'}
          end={<Toggle checked={on} onChange={toggleReminder} label="תזכורת יומית" />} />
        <Row title="שעה" disabled={!on}
          end={
            <TimePicker value={settings.reminderTime} onChange={setTime} disabled={!on} />
          } />
        {on && perm && perm !== 'granted' && (
          <Note tone="warn">
            {perm === 'denied'
              ? 'ההתראות חסומות בדפדפן. כדי לאפשר: נוגעים בסמל המנעול ליד כתובת האתר ← הרשאות ← התראות ← אישור.'
              : perm === 'unsupported' ? 'הדפדפן הזה אינו תומך בהתראות. מומלץ להוסיף תזכורת ליומן (למטה).'
                : 'נדרש אישור להתראות. מכבים ומדליקים שוב את המתג ומאשרים.'}
          </Note>
        )}
        {on && perm === 'granted' && !(support?.standalone && support?.periodicSync) && (
          <Note>כדי שהתזכורת תגיע גם כשהאפליקציה סגורה, כדאי להתקין אותה במסך הבית (בהמשך העמוד).</Note>
        )}
      </Group>

      <Group label="נוסח ההתראה">
        {[...REMINDER_BODIES.map((b, i) => ({ i, b })), { i: -1, b: 'נוסח מתחלף בכל ערב' }].map(({ i, b }) => (
          <Row key={i} title={<span className={i === -1 ? '' : 'font-serif text-body-lg'}>{b}</span>}
            onClick={() => updateSettings({ reminderMessage: i })} role="radio" checked={choice === i}
            end={<span className={`grid h-6 w-6 place-items-center rounded-full ${choice === i ? 'bg-olive text-ivory' : 'border border-line'}`}>{choice === i && <IconCheck size={14} />}</span>} />
        ))}
        {on && perm === 'granted' && (
          <Row title="שליחת התראת ניסיון" onClick={async () => toast((await sendTestNotification()) ? 'התראת ניסיון נשלחה' : 'לא ניתן לשלוח כרגע')} chevron />
        )}
      </Group>

      <Group label="תזכורת ביומן הטלפון" footer="אירוע יומי חוזר שמתריע בדיוק בשעה, גם כשהדפדפן סגור. האירוע כולל רק את הכותרת וקישור לאפליקציה.">
        <Row icon={<IconCalendar />} title="הוספה ליומן Google" href={googleCalendarUrl(settings.reminderTime, appUrl())} chevron />
        <Row icon={<IconDownload />} title="קובץ ליומן אחר (‎.ics)"
          onClick={() => downloadFile(new File([buildICS(settings.reminderTime, appUrl())], 'eser-todot-reminder.ics', { type: 'text/calendar' }))} chevron />
        <Row icon={<IconInfo />} title="איך עובדות התזכורות?" onClick={() => setAbout((v) => !v)} chevron />
        {about && (
          <div className="animate-fade px-5 pb-5 text-caption leading-relaxed text-muted">
            <p>דפדפנים לא מאפשרים לאפליקציית רשת לתזמן התראה לשעה מדויקת כשהיא סגורה לגמרי. לכן:</p>
            <ul className="mt-2 list-disc space-y-1 ps-5">
              <li>כשהאפליקציה פתוחה או ברקע, ההתראה מגיעה בדיוק בשעה.</li>
              <li>כשהיא מותקנת וסגורה (Chrome באנדרואיד), הדפדפן בודק מעת לעת, וההתראה מגיעה בבדיקה הראשונה אחרי השעה. ייתכן עיכוב.</li>
              <li>אירוע ביומן הטלפון מתריע תמיד בזמן.</li>
            </ul>
          </div>
        )}
      </Group>

      {/* ---------------- Privacy & backup ---------------- */}
      <Group label="פרטיות" footer={`נפח בשימוש: ${usage || '—'}${persisted ? ' · אחסון קבוע מאושר' : ''}`}>
        <div className="flex gap-4 px-5 py-4">
          <IconLock className="mt-0.5 shrink-0 text-gold" />
          <p className="text-caption leading-relaxed text-muted">
            ההודיות וההקלטות נשמרות <span className="text-charcoal">רק במכשיר הזה</span>. אין חשבון, אין שרת, ושום דבר לא נשלח לשום מקום.
          </p>
        </div>
      </Group>

      <Group label="גיבוי וייצוא" footer="מומלץ לשמור גיבוי מדי פעם, למשל לפני החלפת טלפון.">
        <Row icon={<IconDownload />} title="שמירת גיבוי מלא" detail="כולל ההקלטות" onClick={() => exportBackup(false)} disabled={busy} chevron />
        {canShareFiles() && <Row icon={<IconShare />} title="שליחת הגיבוי לדרייב או למייל" onClick={() => exportBackup(true)} disabled={busy} chevron />}
        <Row icon={<IconText />} title="ייצוא היומן כטקסט לקריאה" onClick={async () => downloadFile(await buildTextJournal())} disabled={busy} chevron />
        <Row icon={<IconUpload />} title="שחזור מקובץ גיבוי" onClick={() => fileRef.current?.click()} disabled={busy} chevron />
        <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={(e) => onImport(e.target.files?.[0])} />
      </Group>

      {/* ---------------- Install ---------------- */}
      <Group label="האפליקציה בטלפון">
        {support?.standalone ? (
          <Row icon={<IconPhone />} title="מותקנת במסך הבית" end={<IconCheck size={18} className="text-gold" />} />
        ) : install.available ? (
          <Row icon={<IconPhone />} title="התקנה במסך הבית" onClick={async () => { if (await install.prompt()) toast('האפליקציה הותקנה'); refresh(); }} chevron />
        ) : (
          <div className="flex gap-4 px-5 py-4">
            <IconPhone className="mt-0.5 shrink-0 text-gold" />
            <div className="space-y-1.5 text-caption leading-relaxed text-muted">
              <p><span className="text-charcoal">אנדרואיד (Chrome):</span> תפריט ⋮ ← „התקנת אפליקציה”.</p>
              <p><span className="text-charcoal">אייפון (Safari):</span> כפתור השיתוף ← „הוספה למסך הבית”.</p>
            </div>
          </div>
        )}
      </Group>

      <Group>
        <Row icon={<IconTrash />} title={<span className="text-danger">מחיקת כל היומן מהמכשיר</span>} onClick={wipe} />
      </Group>

      <footer className="mt-12 text-center">
        <p className="font-light text-charcoal">עשר תודות לה׳</p>
        <p className="mt-1 text-micro text-muted">עוצרים. מתבוננים. מודים. · גרסה {VERSION}</p>
        <p className="mt-3 text-micro text-muted">יום ההודיה מתחלף ב־04:00, כך שהודיות אחרי חצות נשמרות לערב שעבר.</p>
      </footer>
    </Page>
  );
}

const pad2 = (n: number) => String(n).padStart(2, '0');
function TimePicker({ value, onChange, disabled }: { value: string; onChange: (v: string) => void; disabled?: boolean }) {
  const [h, m] = value.split(':').map(Number);
  const mins = [...new Set([...Array.from({ length: 12 }, (_, i) => i * 5), m])].sort((a, b) => a - b);
  const sel = 'appearance-none rounded-sm bg-ivory px-3 py-1.5 text-center text-body-lg font-light tabular-nums text-charcoal focus:outline-none focus-visible:ring-2 focus-visible:ring-gold disabled:opacity-50';
  return (
    <div className="flex items-center gap-1" dir="ltr">
      <select aria-label="שעה" className={sel} value={h} disabled={disabled} onChange={(e) => onChange(`${pad2(Number(e.target.value))}:${pad2(m)}`)}>
        {Array.from({ length: 24 }, (_, i) => <option key={i} value={i}>{pad2(i)}</option>)}
      </select>
      <span className="text-body-lg text-muted">:</span>
      <select aria-label="דקות" className={sel} value={m} disabled={disabled} onChange={(e) => onChange(`${pad2(h)}:${pad2(Number(e.target.value))}`)}>
        {mins.map((i) => <option key={i} value={i}>{pad2(i)}</option>)}
      </select>
    </div>
  );
}

function Group({ label, footer, children }: { label?: string; footer?: string; children: ReactNode }) {
  return (
    <section className="animate-enter mt-9">
      {label && <h2 className="eyebrow mb-2.5 px-1">{label}</h2>}
      <div className="divide-y divide-line overflow-hidden rounded-lg bg-cream/60">{children}</div>
      {footer && <p className="mt-2 px-1 text-micro leading-relaxed text-muted">{footer}</p>}
    </section>
  );
}

function Row({ icon, title, detail, end, onClick, href, chevron, disabled, role, checked }: {
  icon?: ReactNode; title: ReactNode; detail?: string; end?: ReactNode; onClick?: () => void; href?: string;
  chevron?: boolean; disabled?: boolean; role?: 'radio'; checked?: boolean;
}) {
  const inner = (
    <>
      {icon && <span className="shrink-0 text-gold [&>svg]:h-[21px] [&>svg]:w-[21px]">{icon}</span>}
      <span className="min-w-0 flex-1">
        <span className="block text-body text-charcoal">{title}</span>
        {detail && <span className="block text-micro text-muted">{detail}</span>}
      </span>
      {end}
      {chevron && <IconChevron size={18} className="shrink-0 text-faint" />}
    </>
  );
  const cls = `flex min-h-14 w-full items-center gap-4 px-5 py-3 text-start transition-colors ${disabled ? 'opacity-50' : ''} ${onClick || href ? 'active:bg-cream-deep/60' : ''}`;
  if (href) return <a className={cls} href={href} target="_blank" rel="noopener noreferrer">{inner}</a>;
  if (onClick) return <button className={cls} onClick={onClick} disabled={disabled} role={role} aria-checked={role ? checked : undefined}>{inner}</button>;
  return <div className={cls}>{inner}</div>;
}

function Note({ children, tone }: { children: ReactNode; tone?: 'warn' }) {
  return (
    <div className={`flex gap-3 px-5 py-4 text-caption leading-relaxed ${tone === 'warn' ? 'text-charcoal' : 'text-muted'}`}>
      <span className={`mt-2 h-1.5 w-1.5 shrink-0 rounded-full ${tone === 'warn' ? 'bg-danger' : 'bg-gold'}`} />
      <span>{children}</span>
    </div>
  );
}
