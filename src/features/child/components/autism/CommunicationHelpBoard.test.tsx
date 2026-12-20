import React from 'react';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { useAutismProfileStore } from 'features/child/store/autismProfileStore';
import { fetchTrustedAdultsForChild, requestTrustedAdultSupport } from 'services/supabase/autismProfileService';
import { useAuthStore } from 'store/authStore';
import { emitSpeechEvent, installAuditorySpeechMock, LOCAL_TEST_VOICE } from 'testUtils/auditorySpeechMock';
import { clearReadyChildScope, prepareReadyChildScope } from 'testUtils/readyChildScope';
import CommunicationHelpBoard from './CommunicationHelpBoard';

jest.mock('services/supabase/autismProfileService', () => ({
  fetchTrustedAdultsForChild: jest.fn(),
  requestTrustedAdultSupport: jest.fn(),
}));

let speech: ReturnType<typeof installAuditorySpeechMock>;

const mountBoard = (ownerId = 'child-a', isGuest = false) => render(
  <MemoryRouter>
    <CommunicationHelpBoard
      ownerId={ownerId}
      isGuest={isGuest}
      quickButtons={useAutismProfileStore.getState().profile.communication.quickButtons}
      customPhrases={['Please say that again']}
    />
  </MemoryRouter>,
);

const choose = (phrase: string) => fireEvent.click(screen.getByRole('button', { name: phrase }));
const readAloud = () => fireEvent.click(screen.getByRole('button', { name: 'Read aloud' }));

beforeEach(() => {
  jest.clearAllMocks();
  prepareReadyChildScope('child-a', ['autism']);
  speech = installAuditorySpeechMock();
  (fetchTrustedAdultsForChild as jest.Mock).mockResolvedValue([]);
});

afterEach(() => {
  cleanup();
  speech.restore();
  clearReadyChildScope();
});

test('shows a chosen phrase first and reads it with a local voice on request', () => {
  mountBoard();
  choose('I need a break');
  expect(screen.getByRole('heading', { name: 'I need a break' })).toHaveFocus();
  expect(speech.synth.speak).not.toHaveBeenCalled();

  readAloud();
  expect(speech.utterance()).toMatchObject({ text: 'I need a break', voice: LOCAL_TEST_VOICE });
  act(() => emitSpeechEvent(speech.utterance(), 'onend'));
  readAloud();
  expect(speech.synth.speak).toHaveBeenCalledTimes(2);
  expect(fetchTrustedAdultsForChild).not.toHaveBeenCalled();
  expect(requestTrustedAdultSupport).not.toHaveBeenCalled();
});

test('supports a custom phrase and returns focus to its card after clearing it', () => {
  mountBoard();
  choose('Please say that again');
  readAloud();
  expect(speech.utterance().text).toBe('Please say that again');

  fireEvent.click(screen.getByRole('button', { name: 'Clear phrase' }));
  expect(speech.synth.cancel).toHaveBeenCalledTimes(1);
  expect(screen.queryByRole('heading', { name: 'Please say that again' })).not.toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Please say that again' })).toHaveFocus();
});

test('keeps the phrase readable when the browser offers remote voices only', () => {
  speech.synth.getVoices.mockReturnValue([{ ...LOCAL_TEST_VOICE, localService: false }]);
  mountBoard();
  choose('I need help');
  expect(screen.getByRole('heading', { name: 'I need help' })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Read aloud' })).toBeDisabled();
  expect(screen.getByRole('status')).toHaveTextContent('You can still show the phrase.');
  expect(speech.synth.speak).not.toHaveBeenCalled();
});

test('stops an utterance on request, when the board closes and when the active child changes', () => {
  const board = mountBoard();
  choose('I need help');
  readAloud();
  fireEvent.click(screen.getByRole('button', { name: 'Stop audio' }));
  expect(speech.synth.cancel).toHaveBeenCalledTimes(1);
  readAloud();
  board.unmount();
  expect(speech.synth.cancel).toHaveBeenCalledTimes(2);

  mountBoard();
  choose('I need help');
  readAloud();
  act(() => { prepareReadyChildScope('child-b', ['autism']); });
  expect(speech.synth.cancel).toHaveBeenCalledTimes(3);
  readAloud();
  expect(speech.synth.speak).toHaveBeenCalledTimes(3);
});

test('opens the existing request form separately and leaves submission to the child', async () => {
  mountBoard();
  choose('I need help');
  fireEvent.click(screen.getByRole('button', { name: 'Open support request form' }));
  await waitFor(() => expect(screen.getByRole('button', { name: 'Record support request' })).toBeEnabled());
  expect(fetchTrustedAdultsForChild).toHaveBeenCalledWith('child-a');
  expect(requestTrustedAdultSupport).not.toHaveBeenCalled();
});

test('guest children can show a phrase without an account or an online support form', () => {
  prepareReadyChildScope('guest-child', ['autism']);
  useAuthStore.setState({ user: null, isGuest: true });
  mountBoard('guest-child', true);
  choose('I need a break');
  expect(screen.getByRole('heading', { name: 'I need a break' })).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Open support request form' })).not.toBeInTheDocument();
});
