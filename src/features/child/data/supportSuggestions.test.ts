import { getReadySupportSuggestions } from './supportSuggestions';

describe('getReadySupportSuggestions', () => {
  it('returns only live, unfinished support tools including the new maths practices', () => {
    const suggestions = getReadySupportSuggestions(
      ['dyscalculia', 'dyspraxia'],
      new Set(['dyscalculia-number-line']),
    );

    expect(suggestions.map((activity) => activity.id)).toEqual([
      'dyscalculia-pattern-blocks',
      'dyscalculia-real-world',
      'dyspraxia-sequence-steps',
    ]);
    expect(suggestions.every((activity) => activity.availability !== 'planned')).toBe(true);
  });

  it('deduplicates profile choices and respects the display limit', () => {
    const suggestions = getReadySupportSuggestions(
      ['dyscalculia', 'dyscalculia', 'dyspraxia'],
      new Set(),
      2,
    );

    expect(suggestions.map((activity) => activity.id)).toEqual([
      'dyscalculia-number-line',
      'dyscalculia-pattern-blocks',
    ]);
  });

  it('deduplicates the complete expanded catalogue without relying on truncation', () => {
    const suggestions = getReadySupportSuggestions(['dyscalculia', 'dyscalculia', 'dyspraxia'], new Set(), 20);
    expect(suggestions.map(activity => activity.id)).toEqual([
      'dyscalculia-number-line', 'dyscalculia-pattern-blocks', 'dyscalculia-real-world', 'dyspraxia-sequence-steps',
    ]);
    expect(new Set(suggestions.map(activity => activity.id)).size).toBe(suggestions.length);
  });

  it('filters completed new maths tools as well as the earlier Number Line tool', () => {
    const suggestions = getReadySupportSuggestions(['dyscalculia', 'dyspraxia'], new Set([
      'dyscalculia-number-line', 'dyscalculia-pattern-blocks', 'dyscalculia-real-world',
    ]));
    expect(suggestions.map(activity => activity.id)).toEqual(['dyspraxia-sequence-steps']);
  });

  it.each([0, -1])('returns no suggestions for display limit %s', limit => {
    expect(getReadySupportSuggestions(['dyscalculia'], new Set(), limit)).toEqual([]);
  });
});
