import { useEffect } from 'react';
import { DataProvider, useData } from './lib/store';
import { useRoute } from './lib/router';
import { checkReminderNow, registerPeriodic, scheduleInPage } from './lib/reminder';
import { ErrorState, LoadingScreen, SheetProvider, ToastProvider } from './components/ui';
import Home from './screens/Home';
import Flow from './screens/Flow';
import Complete from './screens/Complete';
import Journal from './screens/Journal';
import DayView from './screens/DayView';
import Settings from './screens/Settings';
import Prayers from './screens/Prayers';
import Prayer from './screens/Prayer';
import Accessibility from './screens/Accessibility';
import { useRef, useState } from 'react';

function Screens() {
  const route = useRoute();
  const { settings, ready, error, reload } = useData();

  // On every navigation: scroll to top, move focus to the screen's heading, and announce it to screen readers.
  const first = useRef(true);
  const [announce, setAnnounce] = useState('');
  useEffect(() => {
    window.scrollTo({ top: 0 });
    if (first.current) { first.current = false; return; }
    const t = window.setTimeout(() => {
      const h = document.querySelector<HTMLElement>('main h1');
      if (h) {
        h.tabIndex = -1;
        h.focus({ preventScroll: true });
        setAnnounce(h.textContent ?? '');
      }
    }, 60);
    return () => clearTimeout(t);
  }, [route]);

  useEffect(() => {
    if (!ready || error) return;
    scheduleInPage(settings.reminderEnabled, settings.reminderTime);
    if (settings.reminderEnabled) {
      registerPeriodic();
      checkReminderNow();
    }
  }, [ready, error, settings.reminderEnabled, settings.reminderTime]);

  if (!ready) return <LoadingScreen />;
  if (error) return <ErrorState title="היומן לא נפתח" body={error} onRetry={reload} />;

  const key = route.name === 'flow' ? 'flow' : JSON.stringify(route);
  const screen = (() => {
    switch (route.name) {
      case 'flow': return <Flow index={route.index} />;
      case 'complete': return <Complete />;
      case 'journal': return <Journal />;
      case 'day': return <DayView date={route.date} />;
      case 'settings': return <Settings />;
      case 'prayers': return <Prayers />;
      case 'prayer': return <Prayer id={route.id} />;
      case 'accessibility': return <Accessibility />;
      default: return <Home />;
    }
  })();
  return (
    <>
      <a href="#main-content" className="sr-only sr-only-focusable btn-secondary"
        onClick={(e) => { e.preventDefault(); document.querySelector<HTMLElement>('main h1')?.focus(); }}>דילוג לתוכן</a>
      <div key={key} id="main-content">{screen}</div>
      <div className="sr-only" aria-live="polite" aria-atomic="true">{announce}</div>
    </>
  );
}

export default function App() {
  return (
    <DataProvider>
      <ToastProvider>
        <SheetProvider>
          <Screens />
        </SheetProvider>
      </ToastProvider>
    </DataProvider>
  );
}
