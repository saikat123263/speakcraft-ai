import { assessConversation } from '../engine/analyzer';
import { ConversationMessage, SessionRecord } from '../types/communication';

function makeSeedSession(params: {
  id: string;
  daysAgo: number;
  language: SessionRecord['language'];
  level: SessionRecord['level'];
  topic: SessionRecord['topic'];
  scenarioId: string;
  scenarioTitle: string;
  characterId: string;
  characterName: string;
  durationSeconds: number;
  userLines: Array<{ text: string; voice?: boolean; conf?: number; wpm?: number }>;
  aiReply: string;
}): SessionRecord {
  const createdAt = new Date(Date.now() - params.daysAgo * 24 * 60 * 60 * 1000).toISOString();
  const messages: ConversationMessage[] = [
    {
      id: `${params.id}-ai-0`,
      sender: 'ai',
      text: params.aiReply,
      timestamp: createdAt,
      language: params.language,
      expression: 'encouraging',
    },
    ...params.userLines.map((line, i) => ({
      id: `${params.id}-u-${i}`,
      sender: 'user' as const,
      text: line.text,
      timestamp: createdAt,
      language: params.language,
      telemetry: {
        inputMode: line.voice ? ('voice' as const) : ('text' as const),
        recognitionConfidence: line.conf,
        wordsPerMinute: line.wpm,
      },
    })),
  ];

  const assessment = assessConversation({
    messages,
    language: params.language,
    level: params.level,
    topic: params.topic,
  });

  return {
    id: params.id,
    createdAt,
    language: params.language,
    level: params.level,
    topic: params.topic,
    scenarioId: params.scenarioId,
    scenarioTitle: params.scenarioTitle,
    characterId: params.characterId,
    characterName: params.characterName,
    durationSeconds: params.durationSeconds,
    isDemo: true,
    engineUsed: 'built-in',
    messages,
    assessment,
  };
}

export const SEED_SESSIONS: SessionRecord[] = [
  makeSeedSession({
    id: 'demo-session-1',
    daysAgo: 9,
    language: 'en-US',
    level: 'intermediate',
    topic: 'interview',
    scenarioId: 'interview-behavioral-star',
    scenarioTitle: 'Behavioral Interview (STAR Method)',
    characterId: 'elena',
    characterName: 'Elena Vance',
    durationSeconds: 260,
    aiReply: 'Walk me through a project or challenge you are genuinely proud of.',
    userLines: [
      {
        text: 'Um i goes to lead a small team and we did not knew how to discuss about the big problem alot.',
        voice: true,
        conf: 0.78,
        wpm: 108,
      },
      {
        text: 'So yeah I am engineer and like there is many things we needed to fix fast...',
        voice: true,
        conf: 0.8,
        wpm: 112,
      },
    ],
  }),
  makeSeedSession({
    id: 'demo-session-2',
    daysAgo: 7,
    language: 'en-US',
    level: 'intermediate',
    topic: 'daily',
    scenarioId: 'daily-cafe-catchup',
    scenarioTitle: 'Café Catch-Up & Nuanced Requests',
    characterId: 'sofia',
    characterName: 'Sofia Morales',
    durationSeconds: 215,
    aiReply: 'Imagine we are catching up at a café—what has been keeping you busy lately?',
    userLines: [
      {
        text: 'This week I started practicing Spanish every morning and it helped my focus.',
        voice: true,
        conf: 0.85,
        wpm: 122,
      },
      {
        text: 'Maybe kind of I still do a mistake when I speak too fast, however I feel better now.',
        voice: true,
        conf: 0.84,
        wpm: 118,
      },
    ],
  }),
  makeSeedSession({
    id: 'demo-session-3',
    daysAgo: 5,
    language: 'es-ES',
    level: 'beginner',
    topic: 'daily',
    scenarioId: 'daily-cafe-catchup',
    scenarioTitle: 'Café Catch-Up & Nuanced Requests',
    characterId: 'sofia',
    characterName: 'Sofia Morales',
    durationSeconds: 195,
    aiReply: '¡Hola! Imagina que estamos tomando un café tranquilamente. ¿Qué te ha tenido ocupado últimamente?',
    userLines: [
      {
        text: 'Hola, pues esta semana estoy practicando español cada mañana para hablar con más seguridad.',
        voice: true,
        conf: 0.86,
        wpm: 116,
      },
      {
        text: 'A veces el problema es encontrar las palabras rápidas, pero disfruto mucho aprender.',
        voice: true,
        conf: 0.87,
        wpm: 120,
      },
    ],
  }),
  makeSeedSession({
    id: 'demo-session-4',
    daysAgo: 3,
    language: 'en-US',
    level: 'intermediate',
    topic: 'public_speaking',
    scenarioId: 'public-keynote-hook',
    scenarioTitle: 'Keynote Opening & Elevator Pitch',
    characterId: 'marcus',
    characterName: 'Marcus Sterling',
    durationSeconds: 280,
    aiReply: 'Open strong with a hook that makes the audience care in the very first ten seconds.',
    userLines: [
      {
        text: 'Imagine losing half your best ideas simply because your opening sentence felt hesitant.',
        voice: true,
        conf: 0.91,
        wpm: 131,
      },
      {
        text: 'Today I want to share a three-step framework that turns nervous pauses into clear executive presence.',
        voice: true,
        conf: 0.9,
        wpm: 134,
      },
    ],
  }),
  makeSeedSession({
    id: 'demo-session-5',
    daysAgo: 1,
    language: 'en-US',
    level: 'advanced',
    topic: 'social',
    scenarioId: 'social-tactful-disagree',
    scenarioTitle: 'Tactful Disagreement in a Group',
    characterId: 'kenji',
    characterName: 'Kenji Takahashi',
    durationSeconds: 245,
    aiReply: 'If someone makes a bold claim you doubt, how do you gently ask them to unpack it?',
    userLines: [
      {
        text: 'I appreciate the speed of that proposal, yet I wonder how our support team handles the spike in edge cases.',
        voice: true,
        conf: 0.93,
        wpm: 129,
      },
      {
        text: 'Could we run a focused two-week pilot first so we validate the assumptions with real customer metrics?',
        voice: true,
        conf: 0.94,
        wpm: 132,
      },
    ],
  }),
];
