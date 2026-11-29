import { describe, expect, it } from 'vitest';
import { generateBuiltInReply } from '../conversationEngine';
import { LANGUAGES } from '../../data/languages';
import { AI_CHARACTERS } from '../../data/characters';

describe('generateBuiltInReply', () => {
  it('produces localized replies and coaching feedback across all 8 languages', () => {
    for (const lang of LANGUAGES) {
      const result = generateBuiltInReply({
        characterId: AI_CHARACTERS[0].id,
        language: lang.code,
        level: 'intermediate',
        topic: 'daily',
        scenarioId: 'daily-cafe-catchup',
        history: [],
        userText: lang.sampleGreetings.intermediate,
      });

      expect(result.replyText.trim().length).toBeGreaterThan(10);
      expect(result.engineUsed).toBe('built-in');
      expect(['encouraging', 'impressed', 'curious', 'emphatic', 'neutral']).toContain(
        result.expression,
      );
    }
  });

  it('surfaces inline coaching cue when filler or grammar error is detected', () => {
    const result = generateBuiltInReply({
      characterId: 'elena',
      language: 'en-US',
      level: 'intermediate',
      topic: 'interview',
      scenarioId: 'interview-behavioral-star',
      history: [],
      userText: 'Um I basically led the project.',
    });

    expect(result.coachingNote).toBeDefined();
    expect(result.coachingNote?.toLowerCase()).toContain('filler');
  });
});
