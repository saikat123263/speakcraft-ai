export type LanguageCode =
  | 'en-US'
  | 'es-ES'
  | 'fr-FR'
  | 'de-DE'
  | 'ja-JP'
  | 'hi-IN'
  | 'bn-IN'
  | 'zh-CN';

export type ProficiencyLevel = 'beginner' | 'intermediate' | 'advanced';

export type TopicCategory =
  | 'daily'
  | 'interview'
  | 'public_speaking'
  | 'social';

export type CharacterExpression =
  | 'neutral'
  | 'listening'
  | 'encouraging'
  | 'thinking'
  | 'impressed'
  | 'curious'
  | 'emphatic';

export type ErrorCategory =
  | 'grammar'
  | 'word_usage'
  | 'hesitation'
  | 'unclear';

export type ErrorSeverity = 'minor' | 'moderate' | 'key_fix';

export interface LanguageConfig {
  code: LanguageCode;
  name: string;
  nativeName: string;
  shortCode: string;
  regionLabel: string;
  rtl?: boolean;
  fillerWords: string[];
  sampleGreetings: Record<ProficiencyLevel, string>;
  starterHints: Record<TopicCategory, string[]>;
  culturalTip: string;
}

export interface CharacterVisualProfile {
  skinBase: string;
  skinShadow: string;
  hairColor: string;
  hairHighlight: string;
  hairStyle: 'waves' | 'short_part' | 'bun_sleek' | 'textured_crop';
  eyeColor: string;
  lipColor: string;
  outfitPrimary: string;
  outfitSecondary: string;
  outfitStyle: 'blazer' | 'turtleneck' | 'sweater' | 'collared_glasses';
  hasGlasses?: boolean;
  earrings?: boolean;
  backdropStart: string;
  backdropEnd: string;
  glowColor: string;
}

export interface AICharacter {
  id: string;
  name: string;
  role: string;
  tagline: string;
  bio: string;
  speakingStyle: string;
  accentPreference: 'female' | 'male';
  voicePitch: number;
  voiceRate: number;
  specialties: TopicCategory[];
  languages: LanguageCode[];
  visual: CharacterVisualProfile;
  openers: Record<TopicCategory, Record<LanguageCode, string>>;
}

export interface Scenario {
  id: string;
  category: TopicCategory;
  title: string;
  subtitle: string;
  description: string;
  goal: string;
  recommendedCharacterId: string;
  prompts?: Partial<Record<LanguageCode, string[]>>;
  evaluationFocus: string[];
}

export interface SpeechTelemetry {
  inputMode: 'voice' | 'text';
  durationMs?: number;
  recognitionConfidence?: number; // 0..1 from Web Speech API
  pauseCount?: number;
  fillerCount?: number;
  wordsPerMinute?: number;
}

export interface ConversationMessage {
  id: string;
  sender: 'user' | 'ai';
  text: string;
  timestamp: string;
  language: LanguageCode;
  expression?: CharacterExpression;
  coachingNote?: string;
  telemetry?: SpeechTelemetry;
}

export interface DimensionScores {
  fluency: number;
  confidence: number;
  grammar: number;
  vocabulary: number;
  pronunciation: number;
  clarity: number;
}

export interface CommunicationError {
  id: string;
  messageId: string;
  category: ErrorCategory;
  severity: ErrorSeverity;
  originalSentence: string;
  flaggedSegment: string;
  startIndex: number;
  endIndex: number;
  explanation: string;
  suggestedCorrection: string;
}

export interface SentenceSuggestion {
  id: string;
  original: string;
  corrected: string;
  elevated: string;
  rationale: string;
}

export interface VocabularyUpgrade {
  originalWord: string;
  upgradedOptions: string[];
  contextTip: string;
  exampleSentence: string;
}

export interface ActionDrill {
  id: string;
  title: string;
  focusDimension: keyof DimensionScores;
  durationLabel: string;
  instruction: string;
  recommendedTopic: TopicCategory;
}

export interface AssessmentReport {
  overallScore: number;
  cefrBand: string;
  readinessLabel: string;
  summary: string;
  pronunciationSource: 'voice_capture' | 'articulation_estimate' | 'hybrid';
  dimensions: DimensionScores;
  errors: CommunicationError[];
  sentenceSuggestions: SentenceSuggestion[];
  vocabularyUpgrades: VocabularyUpgrade[];
  strengths: string[];
  weaknesses: string[];
  dimensionReasons?: Record<keyof DimensionScores, string>;
  actionDrills: ActionDrill[];
  stats: {
    userTurns: number;
    totalWords: number;
    uniqueWords: number;
    lexicalDiversity: number;
    averageWpm: number;
    fillerCount: number;
    voiceTurns: number;
  };
}

export interface DailyActivityEntry {
  dateKey: string; // Local YYYY-MM-DD
  sessions: number;
  liveTurns: number;
  wordsPracticed: number;
  minutes: number;
}

export interface SessionRecord {
  id: string;
  createdAt: string;
  language: LanguageCode;
  level: ProficiencyLevel;
  topic: TopicCategory;
  scenarioId: string;
  scenarioTitle: string;
  characterId: string;
  characterName: string;
  durationSeconds: number;
  isDemo?: boolean;
  engineUsed: 'built-in' | 'gemini-4-hydrogen';
  messages: ConversationMessage[];
  assessment: AssessmentReport;
}

export interface AppSettings {
  geminiApiKey: string;
  useGeminiWhenAvailable: boolean;
  autoSpeakResponses: boolean;
  speechRateMultiplier: number;
  dailyGoalMinutes: number;
  preferredVoiceUriByLang: Partial<Record<LanguageCode, string>>;
}
