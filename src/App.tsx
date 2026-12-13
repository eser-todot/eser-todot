import { useEffect } from 'react';
import { DataProvider, useData } from './lib/store';
import { useRoute } from './lib/router';
import { checkReminderNow, registerPeriodic, scheduleInPage } from './lib/reminder';
import { ToastProvider } from './components/ui';
import Home from './screens/Home';
import Flow from './screens/Flow';
import Complete from './screens/Complete';
import Journal from './screens/Journal';
import DayView from './screens/DayView';
import Settings from './screens/Settings';
import Prayer from './screens/Prayer';

function Screens() {
  const route = useRoute();
  const { settings, ready } = useData();

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [route]);

  // Keep the in-page reminder armed and the background check registered.
  useEffect(() => {
    if (!ready) return;
    scheduleInPage(settings.reminderEnabled, settings.reminderTime);
    if (settings.reminderEnabled) {
      registerPeriodic();
      checkReminderNow();
    }
  }, [ready, settings.reminderEnabled, settings.reminderTime]);

  switch (route.name) {
    case 'flow': return <Flow index={route.index} />;
    case 'complete': return <Complete />;
    case 'journal': return <Journal />;
    case 'day': return <DayView date={route.date} />;
    case 'settings': return <Settings />;
    case 'prayer': return <Prayer id={route.id} />;
    default: return <Home />;
  }
}

export default function App() {
  return (
    <DataProvider>
      <ToastProvider>
        <Screens />
      </ToastProvider>
    </DataProvider>
  );
}
