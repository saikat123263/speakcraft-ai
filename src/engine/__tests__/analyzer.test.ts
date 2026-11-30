import { describe, expect, it } from 'vitest';
import { analyzeMessageErrors, assessConversation } from '../analyzer';
import { computeProgressSummary, toLocalDateKey } from '../storage';
import { SEED_SESSIONS } from '../../data/seedSessions';
import { ConversationMessage, DailyActivityEntry } from '../../types/communication';

function makeUserMsg(
  text: string,
  overrides?: Partial<ConversationMessage>,
): ConversationMessage {
  return {
    id: 'msg-1',
    sender: 'user',
    text,
    timestamp: '2026-11-30T08:00:00.000Z',
    language: 'en-US',
    ...overrides,
  };
}

describe('analyzeMessageErrors', () => {
  it('flags grammar, word usage, hesitation, and unclear issues with exact sentence offsets', () => {
    const msg = makeUserMsg(
      'Um i goes to discuss about the big problem and like maybe kind of I am engineer...',
    );

    const errors = analyzeMessageErrors(msg, 'en-US', 'interview');
    const categories = new Set(errors.map((e) => e.category));

    expect(categories.has('grammar')).toBe(true);
    expect(categories.has('word_usage')).toBe(true);
    expect(categories.has('hesitation')).toBe(true);
    expect(categories.has('unclear')).toBe(true);

    const lowercaseI = errors.find((e) => e.id.includes('en-lowercase-i'));
    expect(lowercaseI).toBeDefined();
    if (lowercaseI) {
      expect(
        lowercaseI.originalSentence.slice(lowercaseI.startIndex, lowercaseI.endIndex),
      ).toBe('i');
    }

    expect(errors.some((e) => e.flaggedSegment.toLowerCase() === 'i goes')).toBe(true);
    expect(errors.some((e) => e.flaggedSegment.toLowerCase() === 'discuss about')).toBe(true);
    expect(errors.some((e) => e.suggestedCorrection === 'I am an engineer')).toBe(true);
  });

  it('catches common grammar errors like "I am agree", "everyone are", and missing apostrophes', () => {
    const msg = makeUserMsg('I am agree that everyone are busy and I dont know why.');
    const errors = analyzeMessageErrors(msg, 'en-US', 'social');

    expect(errors.some((e) => e.suggestedCorrection.toLowerCase() === 'i agree')).toBe(true);
    expect(errors.some((e) => e.suggestedCorrection.toLowerCase() === 'everyone is')).toBe(true);
    expect(errors.some((e) => e.suggestedCorrection === "don't")).toBe(true);
  });

  it('detects multilingual grammar patterns and localized fillers in Spanish', () => {
    const msg = makeUserMsg('Pues yo es estudiante y tengo la problema difícil.', {
      language: 'es-ES',
    });

    const errors = analyzeMessageErrors(msg, 'es-ES', 'daily');
    expect(errors.some((e) => e.category === 'hesitation' && e.flaggedSegment.toLowerCase() === 'pues')).toBe(true);
    expect(errors.some((e) => e.category === 'grammar' && e.suggestedCorrection === 'yo soy')).toBe(true);
    expect(errors.some((e) => e.category === 'grammar' && e.suggestedCorrection === 'el problema')).toBe(true);
  });
});

describe('assessConversation', () => {
  it('computes all 6 dimensions, diagnostic reasons, suggestions, vocabulary upgrades, and drills', () => {
    const messages: ConversationMessage[] = [
      {
        id: 'ai-0',
        sender: 'ai',
        text: 'Tell me about a challenge you solved.',
        timestamp: '2026-11-30T08:00:00.000Z',
        language: 'en-US',
      },
      makeUserMsg(
        'Um in my last role I did a mistake at first, however I fixed the very bad bottleneck quickly.',
        {
          telemetry: {
            inputMode: 'voice',
            recognitionConfidence: 0.91,
            wordsPerMinute: 128,
          },
        },
      ),
    ];

    const report = assessConversation({
      messages,
      language: 'en-US',
      level: 'intermediate',
      topic: 'interview',
    });

    expect(report.overallScore).toBeGreaterThan(0);
    expect(report.overallScore).toBeLessThanOrEqual(100);
    expect(report.pronunciationSource).toBe('voice_capture');
    expect(Object.keys(report.dimensions)).toEqual([
      'fluency',
      'confidence',
      'grammar',
      'vocabulary',
      'pronunciation',
      'clarity',
    ]);
    expect(report.dimensionReasons?.grammar).toContain('grammar issue');
    expect(report.sentenceSuggestions.length).toBeGreaterThan(0);
    expect(report.sentenceSuggestions[0].corrected).toContain('made a mistake');
    expect(report.vocabularyUpgrades.some((u) => u.originalWord === 'very bad')).toBe(true);
    expect(report.actionDrills.length).toBe(3);
  });

  it('calibrates broken grammar noticeably below strong structured communication', () => {
    const brokenReport = assessConversation({
      messages: [
        makeUserMsg('Um i goes to discuss about a very good project and I am engineer.'),
      ],
      language: 'en-US',
      level: 'intermediate',
      topic: 'interview',
    });

    const strongReport = assessConversation({
      messages: [
        makeUserMsg(
          'In my previous role, I redesigned our customer onboarding workflow and reduced setup latency by thirty percent across four regional teams.',
          {
            telemetry: { inputMode: 'voice', recognitionConfidence: 0.94, wordsPerMinute: 132 },
          },
        ),
        makeUserMsg(
          'When unexpected scope changes arrived mid-sprint, I aligned engineering and product around measurable milestones so we launched on time.',
          {
            id: 'msg-2',
            telemetry: { inputMode: 'voice', recognitionConfidence: 0.95, wordsPerMinute: 130 },
          },
        ),
      ],
      language: 'en-US',
      level: 'intermediate',
      topic: 'interview',
    });

    expect(brokenReport.overallScore).toBeLessThan(70);
    expect(strongReport.overallScore).toBeGreaterThanOrEqual(82);
    expect(strongReport.overallScore - brokenReport.overallScore).toBeGreaterThanOrEqual(18);
  });

  it('replaces overlapping grammar fixes like "i goes" -> "I go" cleanly', () => {
    const report = assessConversation({
      messages: [
        makeUserMsg('Um i goes to discuss about a very good project and I am engineer.'),
      ],
      language: 'en-US',
      level: 'intermediate',
      topic: 'interview',
    });

    const corrected = report.sentenceSuggestions[0]?.corrected ?? '';
    expect(corrected).toContain('I go');
    expect(corrected).not.toContain('I goes');
    expect(corrected).toContain('I am an engineer');
    expect(corrected).not.toContain('discuss about');
  });
});

describe('computeProgressSummary daily activity & streaks', () => {
  it('excludes demo sessions from real streak and calculates consecutive local days accurately', () => {
    const demoOnly = computeProgressSummary(SEED_SESSIONS, {}, new Date(2026, 10, 30, 12, 0));
    expect(demoOnly.streakDays).toBe(0);
    expect(demoOnly.last14Days.length).toBe(14);

    const today = new Date(2026, 10, 30, 12, 0);
    const yesterday = new Date(2026, 10, 29, 12, 0);
    const twoDaysAgo = new Date(2026, 10, 28, 12, 0);

    const map: Record<string, DailyActivityEntry> = {
      [toLocalDateKey(twoDaysAgo)]: {
        dateKey: toLocalDateKey(twoDaysAgo),
        sessions: 1,
        liveTurns: 3,
        wordsPracticed: 42,
        minutes: 4.5,
      },
      [toLocalDateKey(yesterday)]: {
        dateKey: toLocalDateKey(yesterday),
        sessions: 1,
        liveTurns: 4,
        wordsPracticed: 60,
        minutes: 6,
      },
      [toLocalDateKey(today)]: {
        dateKey: toLocalDateKey(today),
        sessions: 0,
        liveTurns: 2,
        wordsPracticed: 28,
        minutes: 2.5,
      },
    };

    const active = computeProgressSummary(SEED_SESSIONS, map, today);
    expect(active.streakDays).toBe(3);
    expect(active.longestStreakDays).toBe(3);
    expect(active.todayActivity.liveTurns).toBe(2);
    expect(active.todayActivity.minutes).toBe(2.5);
  });
});
