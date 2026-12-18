import { ClassLiveSessionService } from './classLiveSessionService';

jest.mock('services/supabase/client', () => ({ isSupabaseConfigured: false }));

const GUEST_STORAGE_KEY = 'adaptbuddy-guest-live-sessions';

afterEach(() => localStorage.removeItem(GUEST_STORAGE_KEY));

test.each([
  [
    'Join when you feel ready — we will take it step by step.',
    'Join when you feel ready. We will take it step by step.',
  ],
  [
    'Take a breath — we will start together in a calm, friendly way.',
    'Take a breath. We will start together in a calm, friendly way.',
  ],
  ['Open the book — page 3.', 'Open the book — page 3.'],
])('shows the expected classroom message for %s', async (original, expected) => {
  const stored = JSON.stringify({
    sessions: { demo: { id: 'demo', classId: 'guest-class', focusMessage: original } },
    participants: {},
  });
  localStorage.setItem(GUEST_STORAGE_KEY, stored);

  const snapshot = await ClassLiveSessionService.getSessionSnapshot('demo');

  expect(snapshot?.session.focusMessage).toBe(expected);
  expect(localStorage.getItem(GUEST_STORAGE_KEY)).toBe(stored);
});
