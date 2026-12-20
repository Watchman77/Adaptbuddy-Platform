import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Check, HelpCircle, Hand, MessageSquare, Pause, VolumeX, type LucideIcon } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useLocalSpeech } from 'components/media/useLocalSpeech';
import type { LocalSpeechStatus } from 'components/media/localSpeechController';
import SupportRequestAction from 'components/support/SupportRequestAction';
import { SUPPORT_RECORDING_ENABLED } from 'constants/releaseCapabilities';
import { ROUTES } from 'constants/routes';
import { useAutismProfileStore } from 'features/child/store/autismProfileStore';
import { getCurrentChildScopeId } from 'features/child/store/childProgressReadAccess';
import type { QuickButton } from 'features/child/types/autismProfile';
import { useAuthStore } from 'store/authStore';

interface Props {
  ownerId: string;
  quickButtons: readonly QuickButton[];
  customPhrases: readonly string[];
  isGuest: boolean;
}

const CARD_ICONS = new Map<string, LucideIcon>([
  ['help', Hand],
  ['break', Pause],
  ['loud', VolumeX],
  ['confused', HelpCircle],
  ['finished', Check],
]);

const SPEECH_RATE = 1;
const MAX_AUDIO_LENGTH = 240;

const CONTROL = 'min-h-12 rounded-xl border-2 border-adapt-indigo px-4 py-2 font-bold text-adapt-navy focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-adapt-indigo disabled:opacity-50 dark:border-adapt-cyan dark:text-slate-100 dark:focus-visible:outline-adapt-cyan';

const SPEECH_MESSAGES: Partial<Record<LocalSpeechStatus, string>> = {
  requested: 'Getting ready to speak.',
  playing: 'Reading your phrase aloud.',
  finished: 'Finished reading. You can read it aloud again.',
  stopped: 'Audio stopped.',
  unavailable: 'Audio needs an English voice installed on this device. You can still show the phrase.',
  busy: 'Another device voice is active. You can show your phrase or try again later.',
  error: 'Audio could not play. You can show your phrase or try again.',
  timeout: 'Audio took too long to play. You can show your phrase or try again.',
  'stop-error': 'The device did not confirm that audio stopped. Adjust your device volume if needed.',
};

function CommunicationHelpBoard({ ownerId, quickButtons, customPhrases, isGuest }: Props) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [showRequest, setShowRequest] = useState(false);
  const selectionRef = useRef<HTMLHeadingElement | null>(null);
  const sourceCardRef = useRef<HTMLButtonElement | null>(null);

  const cards = [
    ...quickButtons.filter(card => card.enabled && card.label.trim()).map(card => ({
      id: `card:${card.id}`,
      text: card.label,
      Icon: CARD_ICONS.get(card.id) ?? MessageSquare,
    })),
    ...customPhrases.filter(phrase => phrase.trim()).map(phrase => ({
      id: `phrase:${phrase}`,
      text: phrase,
      Icon: MessageSquare,
    })),
  ];
  const selected = cards.find(card => card.id === selectedId);
  const phrase = selected?.text;
  const canSpeakPhrase = Boolean(phrase && phrase.length <= MAX_AUDIO_LENGTH);

  const hasAccess = useCallback(() => {
    const autism = useAutismProfileStore.getState();
    return getCurrentChildScopeId() === ownerId
      && autism.ownerId === ownerId
      && autism.hydrationStatus === 'ready'
      && autism.profile.childId === ownerId;
  }, [ownerId]);
  const { available, status, play, stop } = useLocalSpeech(
    hasAccess,
    canSpeakPhrase,
    (text, rate) => canSpeakPhrase && text === phrase && rate === SPEECH_RATE,
  );

  useEffect(() => {
    const checkScope = () => {
      if (!hasAccess()) stop();
    };
    const unsubscribeAuth = useAuthStore.subscribe(checkScope);
    const unsubscribeAutism = useAutismProfileStore.subscribe(checkScope);
    checkScope();
    return () => {
      unsubscribeAuth();
      unsubscribeAutism();
    };
  }, [hasAccess, stop]);

  useEffect(() => {
    if (phrase) selectionRef.current?.focus();
  }, [phrase]);

  const audioActive = status === 'requested' || status === 'playing';
  const audioMessage = !canSpeakPhrase
    ? 'This phrase is available to show on screen.'
    : !available
      ? SPEECH_MESSAGES.unavailable
      : SPEECH_MESSAGES[status];

  return (
    <section className="space-y-5 rounded-3xl border border-slate-100 bg-white p-5 shadow-soft dark:border-gray-800 dark:bg-gray-900">
      <div>
        <h2 className="text-lg font-bold text-adapt-navy dark:text-gray-100">Communication Help Board</h2>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">Choose a phrase to show someone nearby. Use Read aloud to play it when you’re ready.</p>
      </div>

      {cards.length > 0 ? (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3" role="group" aria-label="Communication cards">
          {cards.map(({ id, text, Icon }) => (
            <button
              key={id}
              type="button"
              aria-pressed={id === selectedId}
              className={`${CONTROL} min-h-20 break-words bg-indigo-50 p-4 text-center tracking-normal dark:bg-indigo-950/40 ${id === selectedId ? 'ring-2 ring-adapt-indigo dark:ring-adapt-cyan' : ''}`}
              onClick={event => {
                if (!hasAccess()) return;
                stop();
                sourceCardRef.current = event.currentTarget;
                setSelectedId(id);
                if (id === selectedId) selectionRef.current?.focus();
              }}
            >
              <Icon className="mx-auto mb-1 h-6 w-6" aria-hidden />
              {text}
            </button>
          ))}
        </div>
      ) : (
        <p className="text-sm text-slate-600 dark:text-slate-300">Use Profile Wizard to turn on a communication card or add your own phrase.</p>
      )}

      {phrase && (
        <div className="space-y-4 rounded-3xl border-2 border-teal-700 bg-teal-50 p-4 text-teal-950 dark:border-teal-400 dark:bg-teal-950/40 dark:text-teal-50 sm:p-6">
          <h3
            ref={selectionRef}
            tabIndex={-1}
            dir="auto"
            className="whitespace-pre-wrap text-3xl font-extrabold [overflow-wrap:anywhere] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 sm:text-5xl"
          >
            {phrase}
          </h3>
          <div className="flex flex-wrap gap-2">
            <button type="button" className={CONTROL} disabled={!available || !canSpeakPhrase || audioActive} onClick={() => play(phrase, SPEECH_RATE)}>
              Read aloud
            </button>
            <button type="button" className={CONTROL} disabled={!audioActive} onClick={stop}>Stop audio</button>
            <button
              type="button"
              className={CONTROL}
              onClick={() => {
                stop();
                setSelectedId(null);
                sourceCardRef.current?.focus();
              }}
            >
              Clear phrase
            </button>
          </div>
          <p role="status" className="text-sm">{audioMessage}</p>
        </div>
      )}

      <div className="space-y-3 border-t border-slate-200 pt-4 dark:border-slate-700">
        {!isGuest && SUPPORT_RECORDING_ENABLED && (
          <div>
            <button
              type="button"
              className={CONTROL}
              aria-expanded={showRequest}
              onClick={() => {
                if (!hasAccess()) return;
                stop();
                setShowRequest(current => !current);
              }}
            >
              {showRequest ? 'Close support request form' : 'Open support request form'}
            </button>
            {showRequest && <SupportRequestAction source="child-dashboard" urgent={false} contextKey="communication-board" />}
          </div>
        )}
        <Link to={ROUTES.PRONUNCIATION_BUDDY} className="inline-flex min-h-12 items-center font-semibold text-adapt-indigo underline underline-offset-4 dark:text-adapt-cyan">
          Open Pronunciation Buddy
        </Link>
      </div>
    </section>
  );
}

export default CommunicationHelpBoard;
