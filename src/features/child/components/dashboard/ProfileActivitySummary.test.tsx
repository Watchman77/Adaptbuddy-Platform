import React from 'react';
import { cleanup, render, screen, within } from '@testing-library/react';
import { useChildProgressStore } from 'features/child/store/childProgressStore';
import { clearReadyChildScope, prepareReadyChildScope } from 'testUtils/readyChildScope';
import ProfileActivitySummary from './MetricsConstellation';

it('counts distinct activity records from today without interpreting older metric totals', () => {
  jest.useFakeTimers();
  jest.setSystemTime(new Date('2026-11-27T12:00:00.000Z'));
  prepareReadyChildScope();

  try {
    const today = '2026-11-27T11:00:00.000Z';
    const reading = {
      activityId: 'dyslexia-overlay-read',
      neuroId: 'dyslexia',
      completedAt: today,
      starsEarned: 3,
      durationMinutes: 4,
    };
    useChildProgressStore.setState({
      completions: [
        reading,
        { ...reading, completedAt: '2026-11-27T11:05:00.000Z' },
        { ...reading, activityId: 'dyslexia-read-aloud', completedAt: '2026-11-26T12:00:00.000Z' },
        { ...reading, activityId: 'visual-comfort-read', neuroId: 'visual-stress' },
      ],
      metricValues: [{ neuroId: 'dyslexia', value: 49, date: '2026-11-27' }],
    });

    render(<ProfileActivitySummary neuroTypes={['dyslexia', 'adhd']} />);

    const summary = screen.getByRole('region', { name: 'Activities completed today' });
    expect(within(summary).getByText('Dyslexia').closest('li')).toHaveTextContent('Dyslexia1');
    expect(within(summary).getByText('ADHD').closest('li')).toHaveTextContent('ADHD0');
    expect(within(summary).queryByText('49')).not.toBeInTheDocument();
    expect(within(summary).queryByText('Visual Stress')).not.toBeInTheDocument();
  } finally {
    cleanup();
    clearReadyChildScope();
    jest.useRealTimers();
  }
});
