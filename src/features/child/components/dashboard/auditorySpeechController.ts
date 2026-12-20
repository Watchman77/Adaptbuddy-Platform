import { createLocalSpeechController, type LocalSpeechStatus } from 'components/media/localSpeechController';
import { AUDITORY_RATES, AUDITORY_SPEECH_TEXTS } from './auditoryPracticeContent';

export type { LocalSpeechController as AuditorySpeechController, LocalSpeechStatus as AuditorySpeechStatus } from 'components/media/localSpeechController';

export const allowsAuditoryUtterance = (text: string, rate: number) =>
  AUDITORY_SPEECH_TEXTS.has(text) && AUDITORY_RATES.some(value => value === rate);

export const createAuditorySpeechController = (
  canPlay: () => boolean,
  notify: (status: LocalSpeechStatus) => void,
) => createLocalSpeechController(canPlay, notify, allowsAuditoryUtterance);
