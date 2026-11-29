import { SEED_SESSIONS } from '../data/seedSessions';
import {
  AppSettings,
  DimensionScores,
  ErrorCategory,
  SessionRecord,
} from '../types/communication';

const SESSIONS_KEY = 'speakcraft_sessions_v1';
const SETTINGS_KEY = 'speakcraft_settings_v1';

export const DEFAULT_SETTINGS: AppSettings = {
  geminiApiKey:
    (typeof import.meta !== 'undefined' &&
      (import.meta as unknown as { env?: Record<string, string | undefined> }).env?.VITE_GEMINI_API_KEY) ||
    '',
  useGeminiWhenAvailable: true,
  autoSpeakResponses: true,
  speechRateMultiplier: 1.0,
  preferredVoiceUriByLang: {},
};

function hasStorage(): boolean {
  try {
    return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
  } catch {
    return false;
  }
}

export function loadSessions(): SessionRecord[] {
  if (!hasStorage()) return [...SEED_SESSIONS];
  try {
    const raw = window.localStorage.getItem(SESSIONS_KEY);
    if (!raw) {
      window.localStorage.setItem(SESSIONS_KEY, JSON.stringify(SEED_SESSIONS));
      return [...SEED_SESSIONS];
    }
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed as SessionRecord[];
    }
    return [...SEED_SESSIONS];
  } catch {
    return [...SEED_SESSIONS];
  }
}

export function saveSession(session: SessionRecord): SessionRecord[] {
  const existing = loadSessions();
  const updated = [...existing.filter((s) => s.id !== session.id), session].sort(
    (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
  );
  if (hasStorage()) {
    window.localStorage.setItem(SESSIONS_KEY, JSON.stringify(updated));
  }
  return updated;
}

export function clearDemoSessions(): SessionRecord[] {
  const liveOnly = loadSessions().filter((s) => !s.isDemo);
  if (hasStorage()) {
    window.localStorage.setItem(SESSIONS_KEY, JSON.stringify(liveOnly));
  }
  return liveOnly;
}

export function resetToDemoSessions(): SessionRecord[] {
  if (hasStorage()) {
    window.localStorage.setItem(SESSIONS_KEY, JSON.stringify(SEED_SESSIONS));
  }
  return [...SEED_SESSIONS];
}

export function loadSettings(): AppSettings {
  if (!hasStorage()) return { ...DEFAULT_SETTINGS };
  try {
    const raw = window.localStorage.getItem(SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    return { ...DEFAULT_SETTINGS, ...(JSON.parse(raw) as Partial<AppSettings>) };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(settings: AppSettings): void {
  if (hasStorage()) {
    window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  }
}

export interface ProgressSummary {
  totalSessions: number;
  totalMinutes: number;
  averageScore: number;
  latestScore: number;
  scoreDelta: number;
  averageWpm: number;
  streakDays: number;
  dimensionAverages: DimensionScores;
  weakestDimension: keyof DimensionScores;
  strongestDimension: keyof DimensionScores;
  errorCountsByCategory: Record<ErrorCategory, number>;
  languagesPracticed: string[];
}

export function computeProgressSummary(sessions: SessionRecord[]): ProgressSummary {
  const ordered = [...sessions].sort(
    (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
  );

  if (ordered.length === 0) {
    return {
      totalSessions: 0,
      totalMinutes: 0,
      averageScore: 0,
      latestScore: 0,
      scoreDelta: 0,
      averageWpm: 0,
      streakDays: 0,
      dimensionAverages: {
        fluency: 0,
        confidence: 0,
        grammar: 0,
        vocabulary: 0,
        pronunciation: 0,
        clarity: 0,
      },
      weakestDimension: 'fluency',
      strongestDimension: 'clarity',
      errorCountsByCategory: { grammar: 0, word_usage: 0, hesitation: 0, unclear: 0 },
      languagesPracticed: [],
    };
  }

  const totalMinutes = Math.max(
    1,
    Math.round(ordered.reduce((sum, s) => sum + s.durationSeconds, 0) / 60),
  );

  const scores = ordered.map((s) => s.assessment.overallScore);
  const averageScore = Math.round(scores.reduce((a, b) => a + b, 0) / scores.length);
  const latestScore = scores[scores.length - 1];
  const scoreDelta = ordered.length >= 2 ? latestScore - scores[0] : 0;

  const wpmList = ordered.map((s) => s.assessment.stats.averageWpm).filter((w) => w > 0);
  const averageWpm =
    wpmList.length > 0 ? Math.round(wpmList.reduce((a, b) => a + b, 0) / wpmList.length) : 0;

  const dimSums: DimensionScores = {
    fluency: 0,
    confidence: 0,
    grammar: 0,
    vocabulary: 0,
    pronunciation: 0,
    clarity: 0,
  };
  const errorCounts: Record<ErrorCategory, number> = {
    grammar: 0,
    word_usage: 0,
    hesitation: 0,
    unclear: 0,
  };
  const langSet = new Set<string>();
  const daySet = new Set<string>();

  for (const session of ordered) {
    langSet.add(session.language);
    daySet.add(session.createdAt.slice(0, 10));
    const d = session.assessment.dimensions;
    dimSums.fluency += d.fluency;
    dimSums.confidence += d.confidence;
    dimSums.grammar += d.grammar;
    dimSums.vocabulary += d.vocabulary;
    dimSums.pronunciation += d.pronunciation;
    dimSums.clarity += d.clarity;

    for (const err of session.assessment.errors) {
      errorCounts[err.category] += 1;
    }
  }

  const n = ordered.length;
  const dimensionAverages: DimensionScores = {
    fluency: Math.round(dimSums.fluency / n),
    confidence: Math.round(dimSums.confidence / n),
    grammar: Math.round(dimSums.grammar / n),
    vocabulary: Math.round(dimSums.vocabulary / n),
    pronunciation: Math.round(dimSums.pronunciation / n),
    clarity: Math.round(dimSums.clarity / n),
  };

  const entries = Object.entries(dimensionAverages) as Array<[keyof DimensionScores, number]>;
  entries.sort((a, b) => a[1] - b[1]);

  return {
    totalSessions: n,
    totalMinutes,
    averageScore,
    latestScore,
    scoreDelta,
    averageWpm,
    streakDays: daySet.size,
    dimensionAverages,
    weakestDimension: entries[0][0],
    strongestDimension: entries[entries.length - 1][0],
    errorCountsByCategory: errorCounts,
    languagesPracticed: Array.from(langSet),
  };
}
