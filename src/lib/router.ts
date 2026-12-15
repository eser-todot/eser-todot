import { useEffect, useState } from 'react';

export type Route =
  | { name: 'home' }
  | { name: 'flow'; index: number }
  | { name: 'complete' }
  | { name: 'journal' }
  | { name: 'day'; date: string }
  | { name: 'settings' }
  | { name: 'prayers' }
  | { name: 'accessibility' }
  | { name: 'prayer'; id: string };

export function parse(hash: string): Route {
  const p = hash.replace(/^#\/?/, '').split('/');
  switch (p[0]) {
    case 'flow': {
      const n = Number(p[1]);
      return { name: 'flow', index: Number.isInteger(n) && n >= 1 && n <= 10 ? n - 1 : -1 };
    }
    case 'complete': return { name: 'complete' };
    case 'journal': return { name: 'journal' };
    case 'day': return p[1] ? { name: 'day', date: p[1] } : { name: 'journal' };
    case 'settings': return { name: 'settings' };
    case 'prayers': return { name: 'prayers' };
    case 'accessibility': return { name: 'accessibility' };
    case 'prayer': return { name: 'prayer', id: p[1] ?? 'mizmor' };
    default: return { name: 'home' };
  }
}

export function go(path: string, replace = false) {
  const h = '#/' + path.replace(/^\//, '');
  if (replace) history.replaceState(null, '', h);
  else history.pushState(null, '', h);
  window.dispatchEvent(new HashChangeEvent('hashchange'));
}

export function useRoute() {
  const [route, setRoute] = useState(() => parse(location.hash));
  useEffect(() => {
    const on = () => setRoute(parse(location.hash));
    window.addEventListener('hashchange', on);
    window.addEventListener('popstate', on);
    return () => {
      window.removeEventListener('hashchange', on);
      window.removeEventListener('popstate', on);
    };
  }, []);
  return route;
}
