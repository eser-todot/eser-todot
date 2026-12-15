// Personal accessibility preferences. Stored in localStorage so they apply before the first paint.
import { useCallback, useEffect, useState } from 'react';

export interface A11y {
  text: 0 | 1 | 2 | 3;   // 100% · 112.5% · 125% · 140%
  contrast: boolean;     // stronger text, lines and marks
  motion: boolean;       // stop animations
  links: boolean;        // underline links and outline buttons
  plainFont: boolean;    // sans-serif instead of the serif journal font
  spacing: boolean;      // wider letter / word / line spacing
}

export const A11Y_DEFAULT: A11y = { text: 0, contrast: false, motion: false, links: false, plainFont: false, spacing: false };
export const TEXT_SIZES = ['100%', '112.5%', '125%', '140%'] as const;
const KEY = 'eser-todot:a11y';

export function loadA11y(): A11y {
  try {
    return { ...A11Y_DEFAULT, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') };
  } catch {
    return A11Y_DEFAULT;
  }
}

export function applyA11y(a: A11y) {
  const h = document.documentElement;
  h.style.fontSize = TEXT_SIZES[a.text] ?? '100%';
  h.dataset.contrast = a.contrast ? 'high' : '';
  h.dataset.motion = a.motion ? 'reduce' : '';
  h.dataset.links = a.links ? 'on' : '';
  h.dataset.font = a.plainFont ? 'plain' : '';
  h.dataset.spacing = a.spacing ? 'on' : '';
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', '#f8f6f0');
}

const listeners = new Set<(a: A11y) => void>();

export function useA11y() {
  const [a, setA] = useState<A11y>(loadA11y);
  useEffect(() => {
    listeners.add(setA);
    return () => void listeners.delete(setA);
  }, []);
  const update = useCallback((patch: Partial<A11y>) => {
    const next = { ...loadA11y(), ...patch };
    localStorage.setItem(KEY, JSON.stringify(next));
    applyA11y(next);
    listeners.forEach((l) => l(next));
  }, []);
  const reset = useCallback(() => {
    localStorage.removeItem(KEY);
    applyA11y(A11Y_DEFAULT);
    listeners.forEach((l) => l(A11Y_DEFAULT));
  }, []);
  const active = JSON.stringify(a) !== JSON.stringify(A11Y_DEFAULT);
  return { a, update, reset, active };
}
