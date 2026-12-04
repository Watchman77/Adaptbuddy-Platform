import React from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { emitSpeechEvent, installAuditorySpeechMock, LOCAL_TEST_VOICE } from 'testUtils/auditorySpeechMock';
import WelcomeVoiceControl, {
  safeSpokenName,
  voiceWelcomeEnabled,
  welcomeVoiceText,
} from './WelcomeVoiceControl';

let speech: ReturnType<typeof installAuditorySpeechMock>;

beforeEach(() => {
  window.localStorage.clear();
  window.sessionStorage.clear();
  speech = installAuditorySpeechMock();
});

afterEach(() => speech.restore());

test('voice welcome starts off and never speaks without a child choice', () => {
  render(<WelcomeVoiceControl childId="child-a" preferredName="Jude" />);
  expect(screen.getByRole('button', { name: 'Turn voice welcome on' })).toHaveAttribute('aria-pressed', 'false');
  expect(speech.synth.speak).not.toHaveBeenCalled();
  expect(voiceWelcomeEnabled('child-a')).toBe(false);
});

test('turning it on saves a child-scoped preference and speaks a fixed first welcome locally', () => {
  render(<WelcomeVoiceControl childId="child-a" preferredName="Jude" />);
  fireEvent.click(screen.getByRole('button', { name: 'Turn voice welcome on' }));

  expect(voiceWelcomeEnabled('child-a')).toBe(true);
  expect(voiceWelcomeEnabled('child-b')).toBe(false);
  expect(speech.synth.speak).toHaveBeenCalledTimes(1);
  expect(speech.utterance()).toEqual(expect.objectContaining({
    text: 'Hello Jude. Welcome to AdaptBuddy. Is there anything you would like help with, or something you would like to learn today?',
    voice: LOCAL_TEST_VOICE,
    lang: 'en-GB',
    rate: 0.9,
  }));
});

test('an enabled returning child gets one welcome-back greeting per browser session', () => {
  window.localStorage.setItem('adaptbuddy:voice-welcome:enabled:child-a', 'yes');
  window.localStorage.setItem('adaptbuddy:voice-welcome:seen:child-a', 'yes');
  const view = render(<WelcomeVoiceControl childId="child-a" preferredName="Jude" />);
  expect(speech.utterance().text).toBe('Welcome back, Jude. What would you like to do or learn today?');
  act(() => emitSpeechEvent(speech.utterance(), 'onstart'));
  view.unmount();
  render(<WelcomeVoiceControl childId="child-a" preferredName="Jude" />);
  expect(speech.synth.speak).toHaveBeenCalledTimes(1);
});

test('turning voice off stops only the welcome owned by this control', () => {
  render(<WelcomeVoiceControl childId="child-a" preferredName="Jude" />);
  fireEvent.click(screen.getByRole('button', { name: 'Turn voice welcome on' }));
  act(() => emitSpeechEvent(speech.utterance(), 'onstart'));
  fireEvent.click(screen.getByRole('button', { name: 'Turn voice welcome off' }));
  expect(speech.synth.cancel).toHaveBeenCalledTimes(1);
  expect(voiceWelcomeEnabled('child-a')).toBe(false);
});

test('a remote voice is never used as a fallback', () => {
  speech.synth.getVoices.mockReturnValue([{ ...LOCAL_TEST_VOICE, localService: false }]);
  render(<WelcomeVoiceControl childId="child-a" preferredName="Jude" />);
  expect(screen.getByRole('button', { name: 'Hear my welcome' })).toBeDisabled();
  fireEvent.click(screen.getByRole('button', { name: 'Turn voice welcome on' }));
  expect(speech.synth.speak).not.toHaveBeenCalled();
  expect(screen.getByText(/No private on-device English voice is available/)).toBeInTheDocument();
});

test('spoken names are bounded and unsafe text falls back to friend', () => {
  expect(safeSpokenName('  Jude  ')).toBe('Jude');
  expect(safeSpokenName('Jude <script>')).toBe('friend');
  expect(welcomeVoiceText('Jude <script>', false)).toContain('Hello friend.');
});

test('switching child profiles cancels the old welcome and loads the next child preference', () => {
  window.localStorage.setItem('adaptbuddy:voice-welcome:enabled:child-b', 'yes');
  const view = render(<WelcomeVoiceControl childId="child-a" preferredName="Jude" />);
  fireEvent.click(screen.getByRole('button', { name: 'Turn voice welcome on' }));
  act(() => emitSpeechEvent(speech.utterance(), 'onstart'));

  view.rerender(<WelcomeVoiceControl childId="child-b" preferredName="Amara" />);

  expect(speech.synth.cancel).toHaveBeenCalledTimes(1);
  expect(screen.getByRole('button', { name: 'Turn voice welcome off' })).toHaveAttribute('aria-pressed', 'true');
  expect(speech.synth.speak).toHaveBeenCalledTimes(2);
  expect(speech.utterance().text).toContain('Hello Amara.');
});
