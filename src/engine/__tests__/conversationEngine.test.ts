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

  it('responds naturally to greetings without treating "hello" as a topic keyword', () => {
    const result = generateBuiltInReply({
      characterId: 'elena',
      language: 'en-US',
      level: 'intermediate',
      topic: 'interview',
      scenarioId: 'interview-behavioral-star',
      history: [],
      userText: 'Hello! How are you? I am excited to practice today.',
    });

    expect(result.replyText.toLowerCase()).not.toContain('highlighting "hello"');
    expect(result.replyText.toLowerCase()).toContain('doing great');
  });

  it('answers user questions in character and gives examples on help requests', () => {
    const questionResult = generateBuiltInReply({
      characterId: 'sofia',
      language: 'en-US',
      level: 'intermediate',
      topic: 'daily',
      scenarioId: 'daily-cafe-catchup',
      history: [],
      userText: 'What drink would you recommend today?',
    });
    expect(questionResult.replyText.toLowerCase()).toContain('recommend');

    const helpResult = generateBuiltInReply({
      characterId: 'elena',
      language: 'en-US',
      level: 'intermediate',
      topic: 'interview',
      scenarioId: 'interview-behavioral-star',
      history: [],
      userText: 'Can you give me an example?',
    });
    expect(helpResult.replyText.toLowerCase()).toContain('for example');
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
