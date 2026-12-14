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

function Screens() {
  const route = useRoute();
  const { settings, ready, error, reload } = useData();

  useEffect(() => { window.scrollTo({ top: 0 }); }, [route]);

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
      default: return <Home />;
    }
  })();
  return <div key={key}>{screen}</div>;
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
