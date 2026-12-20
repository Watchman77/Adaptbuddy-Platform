import { useCallback, useEffect, useRef, useState } from 'react';
import { createLocalSpeechController, type LocalSpeechController, type LocalSpeechStatus } from './localSpeechController';

export function useLocalSpeech(
  canPlay: () => boolean,
  enabled: boolean,
  allowsUtterance: (text: string, rate: number) => boolean,
) {
  const allowedRef = useRef(canPlay);
  allowedRef.current = canPlay;
  const utterancePolicyRef = useRef(allowsUtterance);
  utterancePolicyRef.current = allowsUtterance;
  const controller = useRef<LocalSpeechController | null>(null);
  const [available, setAvailable] = useState(false);
  const [status, setStatus] = useState<LocalSpeechStatus>('idle');
  useEffect(() => {
    const value = createLocalSpeechController(
      () => allowedRef.current(),
      setStatus,
      (text, rate) => utterancePolicyRef.current(text, rate),
    );
    controller.current = value;
    let synth: SpeechSynthesis | null = null;
    try { synth = window.speechSynthesis ?? null; } catch { /* Text-only fallback. */ }
    const refresh = () => { value.refresh(); setAvailable(value.available()); };
    const hidden = () => { if (document.hidden) value.stop(); };
    const blur = () => value.stop();
    refresh();
    synth?.addEventListener?.('voiceschanged', refresh);
    document.addEventListener('visibilitychange', hidden);
    window.addEventListener('blur', blur);
    return () => {
      value.dispose(); controller.current = null;
      synth?.removeEventListener?.('voiceschanged', refresh);
      document.removeEventListener('visibilitychange', hidden);
      window.removeEventListener('blur', blur);
    };
  }, []);
  const stop = useCallback(() => controller.current?.stop(), []);
  const play = useCallback((text: string, rate: number) => controller.current?.play(text, rate), []);
  const refresh = useCallback(() => {
    controller.current?.refresh(); setAvailable(controller.current?.available() ?? false);
  }, []);
  useEffect(() => { if (!enabled) stop(); }, [enabled, stop]);
  return { available, status, play, stop, refresh };
}
