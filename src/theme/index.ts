import { useEffect, useState } from 'react';
import { translate, type StrKey } from '@/i18n/strings';
import { useStore } from '@/store/useStore';
import { dark, light, type Palette } from './tokens';

export function usePalette(): Palette {
  const theme = useStore((s) => s.settings.theme);
  return theme === 'dark' ? dark : light;
}

export function useT() {
  const lang = useStore((s) => s.settings.lang);
  return (k: StrKey) => translate(lang, k);
}

export function useLang() {
  return useStore((s) => s.settings.lang);
}

/** Simulated "now", re-rendering every `ms`. */
export function useNow(ms = 1000) {
  const now = useStore((s) => s.now);
  const clock = useStore((s) => s.clock);
  const [, setTick] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setTick((x) => x + 1), ms);
    return () => clearInterval(id);
  }, [ms]);
  void clock;
  return now();
}

export * from './tokens';
