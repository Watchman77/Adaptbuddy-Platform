import { useLocalSpeech } from 'components/media/useLocalSpeech';
import { allowsAuditoryUtterance, type AuditorySpeechStatus } from './auditorySpeechController';

export const useAuditorySpeech = (canPlay: () => boolean, enabled: boolean) =>
  useLocalSpeech(canPlay, enabled, allowsAuditoryUtterance);

export const AUDITORY_SPEECH_MESSAGES: Record<AuditorySpeechStatus, string> = {
  idle: 'Audio is optional. Nothing plays automatically.',
  requested: 'Audio requested. You can stop it or read the text.',
  playing: 'Playing optional audio.',
  finished: 'The device finished speaking. Read or replay as often as you need.',
  stopped: 'Audio stopped. Press Play when you choose to hear it again.',
  unavailable: 'No on-device English voice is available. Text-only practice counts equally.',
  busy: 'Another device narration is active or paused. Stop it there first, or use the text.',
  error: 'The device could not play this audio. Use the text or try Play again.',
  timeout: 'The device did not finish the audio in time. Use the text or try Play again.',
  'stop-error': 'The device did not confirm stopping. Use your device sound controls; text-only practice is available.',
};
