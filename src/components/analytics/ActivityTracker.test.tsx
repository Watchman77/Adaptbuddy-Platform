import React from 'react';
import { render } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import ActivityTracker from './ActivityTracker';
import {
  bindAnalyticsLifecycle,
  trackPageView,
} from 'services/analytics/activityTracker';

jest.mock('services/analytics/activityTracker', () => ({
  bindAnalyticsLifecycle: jest.fn(),
  isFirstPartyActivityAnalyticsEnabled: false,
  trackPageView: jest.fn(),
}));

test('keeps individual journey tracking off when the privacy-gated feature is disabled', () => {
  render(
    <MemoryRouter initialEntries={['/guest']}>
      <ActivityTracker />
    </MemoryRouter>,
  );

  expect(bindAnalyticsLifecycle).not.toHaveBeenCalled();
  expect(trackPageView).not.toHaveBeenCalled();
});
