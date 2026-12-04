import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Play, Square, Volume2, VolumeX } from 'lucide-react';

const PREFERENCE_PREFIX = 'adaptbuddy:voice-welcome:enabled:';
const SEEN_PREFIX = 'adaptbuddy:voice-welcome:seen:';
const SESSION_PREFIX = 'adaptbuddy:voice-welcome:played:';

type VoiceStatus = 'idle' | 'playing' | 'finished' | 'stopped' | 'unavailable' | 'busy' | 'error';

interface WelcomeVoiceControlProps {
  childId: string;
  preferredName: string;
}

const key = (prefix: string, childId: string) => `${prefix}${childId}`;

function storageRead(storage: Storage | undefined, storageKey: string): string | null {
  try {
    return storage?.getItem(storageKey) ?? null;
  } catch {
    return null;
  }
}

function storageWrite(storage: Storage | undefined, storageKey: string, value: string | null) {
  try {
    if (!storage) return;
    if (value === null) storage.removeItem(storageKey);
    else storage.setItem(storageKey, value);
  } catch {
    // A blocked storage API leaves the control usable for this page only.
  }
}

export function voiceWelcomeEnabled(childId: string): boolean {
  return typeof window !== 'undefined'
    && storageRead(window.localStorage, key(PREFERENCE_PREFIX, childId)) === 'yes';
}

export function safeSpokenName(value: string): string {
  const candidate = value
    .normalize('NFKC')
    .replace(/[\u200B-\u200D\u2060\uFEFF]/g, '')
    .trim()
    .replace(/\s+/g, ' ');
  if (!candidate || Array.from(candidate).length > 40) return 'friend';
  return /^[\p{L}\p{M}](?:[\p{L}\p{M}' -]{0,38}[\p{L}\p{M}])?$/u.test(candidate)
    ? candidate
    : 'friend';
}

export function welcomeVoiceText(preferredName: string, returning: boolean): string {
  const name = safeSpokenName(preferredName);
  return returning
    ? `Welcome back, ${name}. What would you like to do or learn today?`
    : `Hello ${name}. Welcome to AdaptBuddy. Is there anything you would like help with, or something you would like to learn today?`;
}

const STATUS_MESSAGES: Record<VoiceStatus, string> = {
  idle: 'Voice welcome is optional and starts off.',
  playing: 'Playing your welcome. You can stop it at any time.',
  finished: 'Welcome finished. You can replay it whenever you choose.',
  stopped: 'Welcome stopped.',
  unavailable: 'No private on-device English voice is available. Your written welcome still works.',
  busy: 'Another device voice is already speaking. Stop it there first, then try again.',
  error: 'The device could not play the welcome. Your written welcome still works.',
};

const WelcomeVoiceControl: React.FC<WelcomeVoiceControlProps> = ({ childId, preferredName }) => {
  const [enabled, setEnabled] = useState(() => voiceWelcomeEnabled(childId));
  const [available, setAvailable] = useState(false);
  const [status, setStatus] = useState<VoiceStatus>('idle');
  const activeUtteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
  const activeOwnerRef = useRef<string | null>(null);

  const localVoice = useCallback((): SpeechSynthesisVoice | null => {
    try {
      if (!window.speechSynthesis || typeof window.SpeechSynthesisUtterance !== 'function') return null;
      return window.speechSynthesis.getVoices().find(
        (voice) => voice.localService === true && /^en(?:[-_]|$)/i.test(voice.lang),
      ) ?? null;
    } catch {
      return null;
    }
  }, []);

  const stop = useCallback((nextStatus?: VoiceStatus) => {
    const utterance = activeUtteranceRef.current;
    activeUtteranceRef.current = null;
    activeOwnerRef.current = null;
    if (!utterance) return;
    utterance.onstart = null;
    utterance.onend = null;
    utterance.onerror = null;
    try {
      window.speechSynthesis.cancel();
      if (nextStatus) setStatus(nextStatus);
    } catch {
      if (nextStatus) setStatus('error');
    }
  }, []);

  const speak = useCallback(() => {
    const voice = localVoice();
    if (!voice) {
      setAvailable(false);
      setStatus('unavailable');
      return;
    }
    try {
      const synth = window.speechSynthesis;
      if (activeUtteranceRef.current) stop('stopped');
      if (synth.speaking || synth.pending || synth.paused) {
        setStatus('busy');
        return;
      }

      const returning = storageRead(window.localStorage, key(SEEN_PREFIX, childId)) === 'yes';
      const utterance = new window.SpeechSynthesisUtterance(
        welcomeVoiceText(preferredName, returning),
      );
      utterance.voice = voice;
      utterance.lang = voice.lang;
      utterance.rate = 0.9;
      utterance.pitch = 1;
      activeUtteranceRef.current = utterance;
      activeOwnerRef.current = childId;
      utterance.onstart = () => {
        if (activeUtteranceRef.current !== utterance || activeOwnerRef.current !== childId) return;
        storageWrite(window.localStorage, key(SEEN_PREFIX, childId), 'yes');
        storageWrite(window.sessionStorage, key(SESSION_PREFIX, childId), 'yes');
        setStatus('playing');
      };
      utterance.onend = () => {
        if (activeUtteranceRef.current !== utterance || activeOwnerRef.current !== childId) return;
        activeUtteranceRef.current = null;
        activeOwnerRef.current = null;
        setStatus('finished');
      };
      utterance.onerror = () => {
        if (activeUtteranceRef.current !== utterance || activeOwnerRef.current !== childId) return;
        activeUtteranceRef.current = null;
        activeOwnerRef.current = null;
        setStatus('error');
      };
      synth.speak(utterance);
    } catch {
      activeUtteranceRef.current = null;
      activeOwnerRef.current = null;
      setStatus('error');
    }
  }, [childId, localVoice, preferredName, stop]);

  useEffect(() => {
    // A shared browser may switch between child profiles. Never let one
    // child's welcome continue or carry its preference into another profile.
    stop();
    setEnabled(voiceWelcomeEnabled(childId));
    setStatus('idle');
    const refresh = () => setAvailable(Boolean(localVoice()));
    refresh();
    let synth: SpeechSynthesis | null = null;
    try { synth = window.speechSynthesis ?? null; } catch { /* Written greeting remains available. */ }
    synth?.addEventListener?.('voiceschanged', refresh);
    return () => synth?.removeEventListener?.('voiceschanged', refresh);
  }, [childId, localVoice, stop]);

  useEffect(() => {
    if (!enabled || !available) return;
    if (storageRead(window.sessionStorage, key(SESSION_PREFIX, childId)) === 'yes') return;
    speak();
  }, [available, childId, enabled, speak]);

  useEffect(() => () => stop(), [stop]);

  const isPlaying = status === 'playing';
  const actionLabel = enabled ? 'Turn voice welcome off' : 'Turn voice welcome on';
  const statusMessage = useMemo(() => STATUS_MESSAGES[status], [status]);

  const toggle = () => {
    const next = !enabled;
    setEnabled(next);
    storageWrite(window.localStorage, key(PREFERENCE_PREFIX, childId), next ? 'yes' : null);
    if (!next) {
      stop('stopped');
      storageWrite(window.sessionStorage, key(SESSION_PREFIX, childId), null);
    } else if (!available) {
      setStatus('unavailable');
    }
  };

  return (
    <div className="mt-5 max-w-xl rounded-2xl border border-adapt-indigo/15 bg-white/75 p-4 shadow-sm dark:border-adapt-cyan/20 dark:bg-gray-950/70">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="flex items-center gap-2 font-black text-adapt-navy dark:text-gray-100">
            {enabled ? <Volume2 className="h-4 w-4" aria-hidden /> : <VolumeX className="h-4 w-4" aria-hidden />}
            Voice welcome
          </p>
          <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-gray-400">
            Uses an English voice already on this device. Nothing is recorded or uploaded.
          </p>
        </div>
        <button
          type="button"
          aria-pressed={enabled}
          onClick={toggle}
          className="min-h-11 shrink-0 rounded-full border border-adapt-indigo/25 bg-white px-4 py-2 text-sm font-black text-adapt-indigo transition hover:bg-adapt-indigo/5 dark:border-adapt-cyan/30 dark:bg-gray-900 dark:text-adapt-cyan"
        >
          {actionLabel}
        </button>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-3">
        {isPlaying ? (
          <button
            type="button"
            onClick={() => stop('stopped')}
            className="inline-flex min-h-11 items-center gap-2 rounded-full bg-adapt-navy px-4 py-2 text-sm font-bold text-white dark:bg-adapt-indigo"
          >
            <Square className="h-4 w-4" aria-hidden />
            Stop welcome
          </button>
        ) : (
          <button
            type="button"
            onClick={speak}
            disabled={!available}
            className="inline-flex min-h-11 items-center gap-2 rounded-full bg-adapt-navy px-4 py-2 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-50 dark:bg-adapt-indigo"
          >
            <Play className="h-4 w-4" aria-hidden />
            Hear my welcome
          </button>
        )}
        <p className="text-xs font-semibold text-slate-600 dark:text-gray-400" role="status" aria-live="polite">
          {statusMessage}
        </p>
      </div>
    </div>
  );
};

export default WelcomeVoiceControl;
