import { describe, expect, it } from 'vitest';
import { analyzeMessageErrors, assessConversation } from '../analyzer';
import { computeProgressSummary } from '../storage';
import { SEED_SESSIONS } from '../../data/seedSessions';
import { ConversationMessage } from '../../types/communication';

function makeUserMsg(
  text: string,
  overrides?: Partial<ConversationMessage>,
): ConversationMessage {
  return {
    id: 'msg-1',
    sender: 'user',
    text,
    timestamp: '2026-11-29T08:00:00.000Z',
    language: 'en-US',
    ...overrides,
  };
}

describe('analyzeMessageErrors', () => {
  it('flags grammar, word usage, hesitation, and unclear issues accurately', () => {
    const msg = makeUserMsg(
      'Um i goes to discuss about the big problem and like maybe kind of I am engineer...',
    );

    const errors = analyzeMessageErrors(msg, 'en-US', 'interview');
    const categories = new Set(errors.map((e) => e.category));

    expect(categories.has('grammar')).toBe(true);
    expect(categories.has('word_usage')).toBe(true);
    expect(categories.has('hesitation')).toBe(true);
    expect(categories.has('unclear')).toBe(true);

    expect(errors.some((e) => e.flaggedSegment.toLowerCase() === 'i goes')).toBe(true);
    expect(errors.some((e) => e.flaggedSegment.toLowerCase() === 'discuss about')).toBe(true);
    expect(errors.some((e) => e.suggestedCorrection === 'I am an engineer')).toBe(true);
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
  it('computes all 6 dimensions, sentence suggestions, vocabulary upgrades, and drills', () => {
    const messages: ConversationMessage[] = [
      {
        id: 'ai-0',
        sender: 'ai',
        text: 'Tell me about a challenge you solved.',
        timestamp: '2026-11-29T08:00:00.000Z',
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
    expect(report.sentenceSuggestions.length).toBeGreaterThan(0);
    expect(report.sentenceSuggestions[0].corrected).toContain('made a mistake');
    expect(report.vocabularyUpgrades.some((u) => u.originalWord === 'very bad')).toBe(true);
    expect(report.actionDrills.length).toBe(3);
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

  it('scores higher for clean confident voice delivery than hesitant error-heavy input', () => {
    const weakReport = assessConversation({
      messages: [
        makeUserMsg('Um i goes to say me like maybe kind of there is many things...', {
          telemetry: { inputMode: 'voice', recognitionConfidence: 0.72, wordsPerMinute: 78 },
        }),
      ],
      language: 'en-US',
      level: 'intermediate',
      topic: 'interview',
    });

    const strongReport = assessConversation({
      messages: [
        makeUserMsg(
          'In my previous role, I redesigned our onboarding workflow and reduced customer setup time by thirty percent.',
          {
            telemetry: { inputMode: 'voice', recognitionConfidence: 0.94, wordsPerMinute: 132 },
          },
        ),
      ],
      language: 'en-US',
      level: 'intermediate',
      topic: 'interview',
    });

    expect(strongReport.overallScore).toBeGreaterThan(weakReport.overallScore);
    expect(strongReport.dimensions.grammar).toBeGreaterThan(weakReport.dimensions.grammar);
    expect(strongReport.dimensions.fluency).toBeGreaterThan(weakReport.dimensions.fluency);
  });
});

describe('computeProgressSummary', () => {
  it('aggregates starter seed sessions accurately', () => {
    const summary = computeProgressSummary(SEED_SESSIONS);
    expect(summary.totalSessions).toBe(SEED_SESSIONS.length);
    expect(summary.scoreDelta).toBeGreaterThan(0);
    expect(summary.languagesPracticed).toContain('en-US');
    expect(summary.languagesPracticed).toContain('es-ES');
  });
});
