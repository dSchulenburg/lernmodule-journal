import { describe, it, expect } from 'vitest';
import { DEFAULT_SETTINGS, type JournalEntry } from '../types';

describe('types smoke', () => {
  it('DEFAULT_SETTINGS has enabled=true', () => {
    expect(DEFAULT_SETTINGS.enabled).toBe(true);
    expect(DEFAULT_SETTINGS.swarmOptedIn).toBe(false);
  });

  it('JournalEntry shape compiles', () => {
    const e: JournalEntry = {
      id: 'x',
      timestamp: 0,
      moduleId: 'buchfuehrung',
      sectionId: 's1',
      context: { concepts: ['Soll'] },
      prompt: 'Frage?',
      modality: 'voice',
    };
    expect(e.id).toBe('x');
  });
});
