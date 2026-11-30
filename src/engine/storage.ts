import { SEED_SESSIONS } from '../data/seedSessions';
import {
  AppSettings,
  DailyActivityEntry,
  DimensionScores,
  ErrorCategory,
  SessionRecord,
} from '../types/communication';

const SESSIONS_KEY = 'speakcraft_sessions_v1';
const SETTINGS_KEY = 'speakcraft_settings_v1';
const DAILY_ACTIVITY_KEY = 'speakcraft_daily_activity_v1';

export const DEFAULT_SETTINGS: AppSettings = {
  geminiApiKey:
    (typeof import.meta !== 'undefined' &&
      (import.meta as unknown as { env?: Record<string, string | undefined> }).env?.VITE_GEMINI_API_KEY) ||
    '',
  useGeminiWhenAvailable: true,
  autoSpeakResponses: true,
  speechRateMultiplier: 1.0,
  dailyGoalMinutes: 10,
  preferredVoiceUriByLang: {},
};

function hasStorage(): boolean {
  try {
    return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
  } catch {
    return false;
  }
}

export function toLocalDateKey(input: Date | string = new Date()): string {
  const date = typeof input === 'string' ? new Date(input) : input;
  if (Number.isNaN(date.getTime())) {
    return toLocalDateKey(new Date());
  }
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function shiftLocalDateKey(dateKey: string, offsetDays: number): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + offsetDays);
  return toLocalDateKey(dt);
}

export function loadDailyActivityMap(): Record<string, DailyActivityEntry> {
  if (!hasStorage()) return {};
  try {
    const raw = window.localStorage.getItem(DAILY_ACTIVITY_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return typeof parsed === 'object' && parsed !== null ? parsed : {};
  } catch {
    return {};
  }
}

export function recordLivePracticeTurn(wordsCount: number, secondsSpent = 30): Record<string, DailyActivityEntry> {
  const map = loadDailyActivityMap();
  const todayKey = toLocalDateKey(new Date());
  const current = map[todayKey] ?? {
    dateKey: todayKey,
    sessions: 0,
    liveTurns: 0,
    wordsPracticed: 0,
    minutes: 0,
  };

  const addedMinutes = Math.max(0.4, secondsSpent / 60);
  map[todayKey] = {
    ...current,
    liveTurns: current.liveTurns + 1,
    wordsPracticed: current.wordsPracticed + Math.max(0, wordsCount),
    minutes: Number((current.minutes + addedMinutes).toFixed(1)),
  };

  if (hasStorage()) {
    window.localStorage.setItem(DAILY_ACTIVITY_KEY, JSON.stringify(map));
  }
  return map;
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
    const map = loadDailyActivityMap();
    const key = toLocalDateKey(session.createdAt);
    const entry = map[key] ?? {
      dateKey: key,
      sessions: 0,
      liveTurns: 0,
      wordsPracticed: 0,
      minutes: 0,
    };
    const sessionMinutes = Number(Math.max(1, session.durationSeconds / 60).toFixed(1));
    map[key] = {
      ...entry,
      sessions: entry.sessions + 1,
      minutes: Number(Math.max(entry.minutes, entry.sessions === 0 ? sessionMinutes : entry.minutes + sessionMinutes * 0.5).toFixed(1)),
    };
    window.localStorage.setItem(DAILY_ACTIVITY_KEY, JSON.stringify(map));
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
  liveSessionsCount: number;
  totalMinutes: number;
  averageScore: number;
  latestScore: number;
  scoreDelta: number;
  averageWpm: number;
  streakDays: number;
  longestStreakDays: number;
  activeDaysCount: number;
  todayActivity: DailyActivityEntry;
  last14Days: DailyActivityEntry[];
  dimensionAverages: DimensionScores;
  weakestDimension: keyof DimensionScores;
  strongestDimension: keyof DimensionScores;
  errorCountsByCategory: Record<ErrorCategory, number>;
  languagesPracticed: string[];
}

export function computeProgressSummary(
  sessions: SessionRecord[],
  dailyActivityMap: Record<string, DailyActivityEntry> = loadDailyActivityMap(),
  referenceNow: Date = new Date(),
): ProgressSummary {
  const ordered = [...sessions].sort(
    (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
  );

  const todayKey = toLocalDateKey(referenceNow);

  // Merge live sessions + live turn activity (excluding demo sessions from streak so streak reflects real user practice!)
  const mergedDayMap: Record<string, DailyActivityEntry> = {};
  for (const [key, entry] of Object.entries(dailyActivityMap)) {
    mergedDayMap[key] = { ...entry };
  }

  for (const s of ordered) {
    if (s.isDemo) continue;
    const key = toLocalDateKey(s.createdAt);
    const existing = mergedDayMap[key] ?? {
      dateKey: key,
      sessions: 0,
      liveTurns: 0,
      wordsPracticed: 0,
      minutes: 0,
    };
    mergedDayMap[key] = {
      dateKey: key,
      sessions: Math.max(existing.sessions, 1),
      liveTurns: Math.max(existing.liveTurns, s.assessment.stats.userTurns),
      wordsPracticed: Math.max(existing.wordsPracticed, s.assessment.stats.totalWords),
      minutes: Number(Math.max(existing.minutes, Math.max(1, s.durationSeconds / 60)).toFixed(1)),
    };
  }

  const todayActivity: DailyActivityEntry = mergedDayMap[todayKey] ?? {
    dateKey: todayKey,
    sessions: 0,
    liveTurns: 0,
    wordsPracticed: 0,
    minutes: 0,
  };

  // Build consecutive current streak ending today (or yesterday if not yet practiced today)
  const activeKeys = new Set(
    Object.values(mergedDayMap)
      .filter((d) => d.sessions > 0 || d.liveTurns > 0)
      .map((d) => d.dateKey),
  );

  let streakDays = 0;
  let cursor = activeKeys.has(todayKey) ? todayKey : shiftLocalDateKey(todayKey, -1);
  while (activeKeys.has(cursor)) {
    streakDays += 1;
    cursor = shiftLocalDateKey(cursor, -1);
  }

  // Compute longest streak across all recorded live days
  const sortedActiveKeys = Array.from(activeKeys).sort();
  let longestStreakDays = 0;
  let run = 0;
  let prevKey: string | null = null;
  for (const k of sortedActiveKeys) {
    if (prevKey && shiftLocalDateKey(prevKey, 1) === k) {
      run += 1;
    } else {
      run = 1;
    }
    longestStreakDays = Math.max(longestStreakDays, run);
    prevKey = k;
  }

  // Build last 14 days calendar array (oldest -> today)
  const last14Days: DailyActivityEntry[] = [];
  for (let offset = -13; offset <= 0; offset += 1) {
    const dk = shiftLocalDateKey(todayKey, offset);
    last14Days.push(
      mergedDayMap[dk] ?? {
        dateKey: dk,
        sessions: 0,
        liveTurns: 0,
        wordsPracticed: 0,
        minutes: 0,
      },
    );
  }

  if (ordered.length === 0) {
    return {
      totalSessions: 0,
      liveSessionsCount: 0,
      totalMinutes: Math.round(todayActivity.minutes),
      averageScore: 0,
      latestScore: 0,
      scoreDelta: 0,
      averageWpm: 0,
      streakDays,
      longestStreakDays,
      activeDaysCount: activeKeys.size,
      todayActivity,
      last14Days,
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

  for (const session of ordered) {
    langSet.add(session.language);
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
    liveSessionsCount: ordered.filter((s) => !s.isDemo).length,
    totalMinutes,
    averageScore,
    latestScore,
    scoreDelta,
    averageWpm,
    streakDays,
    longestStreakDays,
    activeDaysCount: activeKeys.size,
    todayActivity,
    last14Days,
    dimensionAverages,
    weakestDimension: entries[0][0],
    strongestDimension: entries[entries.length - 1][0],
    errorCountsByCategory: errorCounts,
    languagesPracticed: Array.from(langSet),
  };
}
