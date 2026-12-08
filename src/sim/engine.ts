import * as Speech from 'expo-speech';
import { useEffect, useRef } from 'react';
import { useStore } from '@/store/useStore';

/** Drives simulated time-based behaviour: walking, reminders, periodic sensor readings. */
export function useSimulationEngine() {
  useEffect(() => {
    let last = Date.now();
    const id = setInterval(() => {
      const t = Date.now();
      useStore.getState().tick(t - last);
      last = t;
    }, 250);
    return () => clearInterval(id);
  }, []);
}

const LOCALE = { en: 'en-US', fr: 'fr-FR', ar: 'ar-SA' } as const;

/** Speaks every new earpiece utterance with the platform text-to-speech (if available). */
export function useSpeechOutput() {
  const last = useStore((s) => s.utterances[s.utterances.length - 1]);
  const voice = useStore((s) => s.settings.voice);
  const rate = useStore((s) => s.settings.voiceRate);
  const lang = useStore((s) => s.settings.lang);
  const spoken = useRef<string | null>(last?.id ?? null);
  useEffect(() => {
    if (!last || last.id === spoken.current) return;
    spoken.current = last.id;
    if (!voice) return;
    try {
      Speech.stop();
      Speech.speak(last.text, { language: LOCALE[lang], rate });
    } catch {
      // TTS unavailable (e.g. headless browser) — the text is still shown in the earpiece panel.
    }
  }, [last, voice, rate, lang]);
}
