import { LANGUAGE_MAP } from '../data/languages';
import {
  ActionDrill,
  AssessmentReport,
  CommunicationError,
  ConversationMessage,
  DimensionScores,
  ErrorCategory,
  ErrorSeverity,
  LanguageCode,
  ProficiencyLevel,
  SentenceSuggestion,
  TopicCategory,
  VocabularyUpgrade,
} from '../types/communication';

interface PatternRule {
  id: string;
  regex: RegExp;
  category: ErrorCategory;
  severity: ErrorSeverity;
  explanation: string;
  replaceWith: string | ((match: string) => string);
  languages?: LanguageCode[];
}

const GRAMMAR_AND_USAGE_RULES: PatternRule[] = [
  {
    id: 'en-lowercase-i',
    regex: /\bi\b/g,
    category: 'grammar',
    severity: 'minor',
    explanation: 'The pronoun "I" is always capitalized in English.',
    replaceWith: 'I',
    languages: ['en-US'],
  },
  {
    id: 'en-sv-i-goes',
    regex: /\bI\s+(goes|is|has|are|were)\b/gi,
    category: 'grammar',
    severity: 'key_fix',
    explanation: 'Subject-verb mismatch: pair "I" with "go", "am", "have", or "was".',
    replaceWith: (m) => {
      const lower = m.toLowerCase();
      if (lower.endsWith('goes')) return 'I go';
      if (lower.endsWith('is') || lower.endsWith('are')) return 'I am';
      if (lower.endsWith('has')) return 'I have';
      return 'I was';
    },
    languages: ['en-US'],
  },
  {
    id: 'en-sv-he-she-base',
    regex: /\b(he|she|it)\s+(go|have|do|don't|make)\b/gi,
    category: 'grammar',
    severity: 'key_fix',
    explanation: 'Third-person singular verbs take "-s/-es" ("goes", "has", "does", "doesn\'t").',
    replaceWith: (m) => {
      const [subj, verb] = m.split(/\s+/);
      const v = verb.toLowerCase();
      const map: Record<string, string> = {
        go: 'goes',
        have: 'has',
        do: 'does',
        "don't": "doesn't",
        make: 'makes',
      };
      return `${subj} ${map[v] ?? `${v}s`}`;
    },
    languages: ['en-US'],
  },
  {
    id: 'en-didnt-past',
    regex: /\b(didn't|did not)\s+(went|came|saw|knew|made|took|told|ate|wrote)\b/gi,
    category: 'grammar',
    severity: 'key_fix',
    explanation: 'After "did not / didn\'t", always use the base verb instead of the past tense.',
    replaceWith: (m) => {
      const [aux, past] = m.split(/\s+(?=\S+$)/);
      const baseMap: Record<string, string> = {
        went: 'go',
        came: 'come',
        saw: 'see',
        knew: 'know',
        made: 'make',
        took: 'take',
        told: 'tell',
        ate: 'eat',
        wrote: 'write',
      };
      return `${aux} ${baseMap[past.toLowerCase()] ?? past}`;
    },
    languages: ['en-US'],
  },
  {
    id: 'en-double-comp',
    regex: /\b(more\s+better|more\s+easier|more\s+faster|most\s+best|most\s+fastest)\b/gi,
    category: 'grammar',
    severity: 'moderate',
    explanation: 'Avoid stacking "more/most" with an irregular or "-er/-est" comparative.',
    replaceWith: (m) => {
      const lower = m.toLowerCase();
      if (lower.includes('better')) return 'better';
      if (lower.includes('easier')) return 'easier';
      if (lower.includes('faster')) return 'faster';
      if (lower.includes('best')) return 'best';
      return 'fastest';
    },
    languages: ['en-US'],
  },
  {
    id: 'en-missing-article-role',
    regex: /\b(I am|I'm|he is|she is)\s+(engineer|developer|designer|student|manager|teacher|doctor|analyst|speaker)\b/gi,
    category: 'grammar',
    severity: 'moderate',
    explanation: 'Singular countable professions require an article ("a" or "an").',
    replaceWith: (m) => {
      const parts = m.split(/\s+/);
      const noun = parts[parts.length - 1];
      const prefix = parts.slice(0, -1).join(' ');
      const article = /^[aeiou]/i.test(noun) ? 'an' : 'a';
      return `${prefix} ${article} ${noun}`;
    },
    languages: ['en-US'],
  },
  {
    id: 'en-uncountable-plural',
    regex: /\b(informations|advices|equipments|furnitures|knowledges|peoples)\b/gi,
    category: 'grammar',
    severity: 'moderate',
    explanation: 'This noun is uncountable (or already plural in standard usage) and does not take a trailing "-s".',
    replaceWith: (m) => m.slice(0, -1),
    languages: ['en-US'],
  },
  {
    id: 'en-there-is-many',
    regex: /\bthere\s+is\s+(many|several|multiple|two|three|four|five|lots of)\b/gi,
    category: 'grammar',
    severity: 'moderate',
    explanation: 'Use "there are" before plural quantifiers.',
    replaceWith: (m) => m.replace(/there\s+is/i, 'there are'),
    languages: ['en-US'],
  },
  // Word Usage & Collocation errors
  {
    id: 'en-discuss-about',
    regex: /\bdiscuss\s+about\b/gi,
    category: 'word_usage',
    severity: 'moderate',
    explanation: '"Discuss" already means "talk about", so drop the extra "about".',
    replaceWith: 'discuss',
    languages: ['en-US'],
  },
  {
    id: 'en-return-back',
    regex: /\b(return|revert)\s+back\b/gi,
    category: 'word_usage',
    severity: 'minor',
    explanation: '"Return" already implies going back; "revert" means returning to a prior state. Use "reply" or "return".',
    replaceWith: (m) => (/^revert/i.test(m) ? 'reply' : 'return'),
    languages: ['en-US'],
  },
  {
    id: 'en-say-me',
    regex: /\bsay\s+me\b/gi,
    category: 'word_usage',
    severity: 'moderate',
    explanation: 'Use "tell me" (takes a direct person object) instead of "say me".',
    replaceWith: 'tell me',
    languages: ['en-US'],
  },
  {
    id: 'en-do-mistake',
    regex: /\b(do|did|doing)\s+a\s+mistake\b/gi,
    category: 'word_usage',
    severity: 'moderate',
    explanation: 'Natural English collocation is "make a mistake" rather than "do a mistake".',
    replaceWith: (m) => {
      if (/^did/i.test(m)) return 'made a mistake';
      if (/^doing/i.test(m)) return 'making a mistake';
      return 'make a mistake';
    },
    languages: ['en-US'],
  },
  {
    id: 'en-cope-up',
    regex: /\bcope\s+up\s+with\b/gi,
    category: 'word_usage',
    severity: 'moderate',
    explanation: 'Standard idiom is "cope with" (without "up").',
    replaceWith: 'cope with',
    languages: ['en-US'],
  },
  {
    id: 'en-your-youre',
    regex: /\byour\s+(welcome|right|wrong|going|doing|ready|amazing)\b/gi,
    category: 'word_usage',
    severity: 'moderate',
    explanation: 'Use the contraction "you\'re" ("you are") instead of possessive "your".',
    replaceWith: (m) => `you're ${m.split(/\s+/)[1]}`,
    languages: ['en-US'],
  },
  {
    id: 'en-their-there',
    regex: /\btheir\s+(is|are|was|were)\b/gi,
    category: 'word_usage',
    severity: 'moderate',
    explanation: 'Use "there" (existence/location) instead of possessive "their".',
    replaceWith: (m) => `there ${m.split(/\s+/)[1]}`,
    languages: ['en-US'],
  },
  {
    id: 'en-alot',
    regex: /\balot\b/gi,
    category: 'word_usage',
    severity: 'minor',
    explanation: '"A lot" is written as two separate words.',
    replaceWith: 'a lot',
    languages: ['en-US'],
  },
  {
    id: 'en-loose-lose',
    regex: /\bloose\s+(weight|time|focus|track|control|the\s+opportunity|my\s+job)\b/gi,
    category: 'word_usage',
    severity: 'moderate',
    explanation: '"Lose" is the verb meaning misplace or fail to keep; "loose" means not tight.',
    replaceWith: (m) => m.replace(/^loose/i, 'lose'),
    languages: ['en-US'],
  },
  // Multilingual grammar/usage helpers
  {
    id: 'es-yo-es',
    regex: /\byo\s+(es|tienes|va|somos)\b/gi,
    category: 'grammar',
    severity: 'key_fix',
    explanation: 'Conjugate the verb to match "yo" ("soy", "tengo", "voy").',
    replaceWith: (m) => {
      const v = m.split(/\s+/)[1].toLowerCase();
      if (v === 'es') return 'yo soy';
      if (v === 'tienes') return 'yo tengo';
      if (v === 'va') return 'yo voy';
      return 'yo soy';
    },
    languages: ['es-ES'],
  },
  {
    id: 'es-la-problema',
    regex: /\bla\s+problema\b/gi,
    category: 'grammar',
    severity: 'moderate',
    explanation: '"Problema" is masculine despite ending in "-a": use "el problema".',
    replaceWith: 'el problema',
    languages: ['es-ES'],
  },
  {
    id: 'fr-a-le',
    regex: /\bà\s+le\b/gi,
    category: 'grammar',
    severity: 'moderate',
    explanation: 'In French, "à + le" always contracts to "au".',
    replaceWith: 'au',
    languages: ['fr-FR'],
  },
  {
    id: 'de-mehr-besser',
    regex: /\bmehr\s+besser\b/gi,
    category: 'grammar',
    severity: 'moderate',
    explanation: 'Use "besser" on its own rather than "mehr besser".',
    replaceWith: 'besser',
    languages: ['de-DE'],
  },
];

interface VocabReplacementRule {
  pattern: RegExp;
  originalWord: string;
  upgradedOptions: string[];
  contextTip: string;
  exampleSentence: string;
}

const ENGLISH_VOCAB_UPGRADES: VocabReplacementRule[] = [
  {
    pattern: /\bvery\s+good\b/i,
    originalWord: 'very good',
    upgradedOptions: ['compelling', 'exceptional', 'impactful'],
    contextTip: 'Replace "very + adjective" with a single vivid adjective for instant authority.',
    exampleSentence: 'Our redesigned onboarding produced an impactful lift in retention.',
  },
  {
    pattern: /\bvery\s+bad\b/i,
    originalWord: 'very bad',
    upgradedOptions: ['detrimental', 'severely flawed', 'counterproductive'],
    contextTip: 'Specific negative descriptors sound analytical rather than reactive.',
    exampleSentence: 'The delayed handoff proved counterproductive to our sprint goals.',
  },
  {
    pattern: /\bbig\s+problem\b/i,
    originalWord: 'big problem',
    upgradedOptions: ['critical bottleneck', 'pressing challenge', 'systemic obstacle'],
    contextTip: 'Frame problems precisely in professional and public-speaking settings.',
    exampleSentence: 'Unclear ownership was our most pressing challenge during launch.',
  },
  {
    pattern: /\bthings\b|\bstuff\b/i,
    originalWord: 'things / stuff',
    upgradedOptions: ['deliverables', 'priorities', 'factors'],
    contextTip: 'Vague nouns dilute clarity—name the concrete unit whenever possible.',
    exampleSentence: 'We aligned on three core priorities before Tuesday.',
  },
  {
    pattern: /\bgood\b/i,
    originalWord: 'good',
    upgradedOptions: ['effective', 'valuable', 'constructive'],
    contextTip: 'Choose a sharper adjective that specifies *why* something worked.',
    exampleSentence: 'Her feedback was remarkably constructive.',
  },
  {
    pattern: /\bhelp\b/i,
    originalWord: 'help',
    upgradedOptions: ['enable', 'streamline', 'accelerate'],
    contextTip: 'Stronger action verbs convey leadership and measurable impact.',
    exampleSentence: 'That checklist helped streamline client handoffs.',
  },
  {
    pattern: /\btell\b/i,
    originalWord: 'tell',
    upgradedOptions: ['articulate', 'illustrate', 'convey'],
    contextTip: 'Precision communication verbs elevate presentations and interviews.',
    exampleSentence: 'Let me illustrate that trend with one customer story.',
  },
];

const HEDGING_PHRASES = [
  /\b(kind\s+of|sort\s+of|maybe\s+perhaps|i\s+guess\s+maybe|probably\s+like)\b/gi,
  /\bi\s+just\s+wanted\s+to\s+say\b/gi,
];

function splitSentences(text: string): string[] {
  const cleaned = text.trim();
  if (!cleaned) return [];
  const parts = cleaned
    .split(/(?<=[.!?।。！？])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
  return parts.length > 0 ? parts : [cleaned];
}

function countWords(text: string, language: LanguageCode): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  if (language === 'ja-JP' || language === 'zh-CN') {
    const cjkChars = trimmed.replace(/[\s\p{P}]/gu, '').length;
    const latinWords = (trimmed.match(/[A-Za-z0-9]+/g) ?? []).length;
    return Math.max(latinWords, Math.ceil(cjkChars / 2));
  }
  return trimmed.split(/\s+/).filter(Boolean).length;
}

function escapeRegex(literal: string): string {
  return literal.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function analyzeMessageErrors(
  message: ConversationMessage,
  language: LanguageCode,
  topic: TopicCategory,
): CommunicationError[] {
  const errors: CommunicationError[] = [];
  const text = message.text.trim();
  if (!text) return errors;

  const langConfig = LANGUAGE_MAP[language];
  const sentences = splitSentences(text);

  // 1. Pattern-based Grammar and Word Usage
  for (const rule of GRAMMAR_AND_USAGE_RULES) {
    if (rule.languages && !rule.languages.includes(language)) continue;
    rule.regex.lastIndex = 0;
    let match: RegExpExecArray | null;
    while ((match = rule.regex.exec(text)) !== null) {
      const flagged = match[0];
      const replacement =
        typeof rule.replaceWith === 'function' ? rule.replaceWith(flagged) : rule.replaceWith;
      const startIndex = match.index;
      const endIndex = startIndex + flagged.length;
      const containingSentence =
        sentences.find((s) => s.includes(flagged)) ?? text;

      errors.push({
        id: `${message.id}-${rule.id}-${startIndex}`,
        messageId: message.id,
        category: rule.category,
        severity: rule.severity,
        originalSentence: containingSentence,
        flaggedSegment: flagged,
        startIndex,
        endIndex,
        explanation: rule.explanation,
        suggestedCorrection: replacement,
      });
    }
  }

  // 2. Hesitation & Filler Detection
  for (const filler of langConfig.fillerWords) {
    const isLatin = /^[a-zA-Z\s']+$/.test(filler);
    const regex = isLatin
      ? new RegExp(`\\b${escapeRegex(filler)}\\b`, 'gi')
      : new RegExp(escapeRegex(filler), 'g');
    let match: RegExpExecArray | null;
    while ((match = regex.exec(text)) !== null) {
      const flagged = match[0];
      const containingSentence = sentences.find((s) => s.includes(flagged)) ?? text;
      errors.push({
        id: `${message.id}-filler-${match.index}`,
        messageId: message.id,
        category: 'hesitation',
        severity: 'minor',
        originalSentence: containingSentence,
        flaggedSegment: flagged,
        startIndex: match.index,
        endIndex: match.index + flagged.length,
        explanation: `Filler expression "${flagged}" slows momentum. Replace it with a brief silent breath.`,
        suggestedCorrection: '(pause silently)',
      });
    }
  }

  // Repeated adjacent words (stutter / hesitation)
  const repeatRegex = /\b([A-Za-zÀ-ÿ]+)\s+\1\b/gi;
  let repeatMatch: RegExpExecArray | null;
  while ((repeatMatch = repeatRegex.exec(text)) !== null) {
    const flagged = repeatMatch[0];
    errors.push({
      id: `${message.id}-repeat-${repeatMatch.index}`,
      messageId: message.id,
      category: 'hesitation',
      severity: 'moderate',
      originalSentence: text,
      flaggedSegment: flagged,
      startIndex: repeatMatch.index,
      endIndex: repeatMatch.index + flagged.length,
      explanation: `Repeated word "${repeatMatch[1]}" indicates a mid-sentence hesitation.`,
      suggestedCorrection: repeatMatch[1],
    });
  }

  // Ellipsis hesitation pauses
  if (text.includes('...')) {
    const idx = text.indexOf('...');
    errors.push({
      id: `${message.id}-ellipsis-${idx}`,
      messageId: message.id,
      category: 'hesitation',
      severity: 'minor',
      originalSentence: text,
      flaggedSegment: '...',
      startIndex: idx,
      endIndex: idx + 3,
      explanation: 'Trailing ellipsis signals mid-thought uncertainty. Complete the thought cleanly.',
      suggestedCorrection: '.',
    });
  }

  // Voice telemetry pause detection
  if ((message.telemetry?.pauseCount ?? 0) >= 2) {
    errors.push({
      id: `${message.id}-voice-pauses`,
      messageId: message.id,
      category: 'hesitation',
      severity: 'minor',
      originalSentence: text,
      flaggedSegment: text.slice(0, Math.min(28, text.length)),
      startIndex: 0,
      endIndex: Math.min(28, text.length),
      explanation: `${message.telemetry?.pauseCount} noticeable voice pauses detected in this turn.`,
      suggestedCorrection: 'Outline your main point mentally before starting the sentence.',
    });
  }

  // 3. Unclear Sentences & Hedging / Run-on checks
  for (const hedgeRegex of HEDGING_PHRASES) {
    hedgeRegex.lastIndex = 0;
    let hMatch: RegExpExecArray | null;
    while ((hMatch = hedgeRegex.exec(text)) !== null) {
      const flagged = hMatch[0];
      errors.push({
        id: `${message.id}-hedge-${hMatch.index}`,
        messageId: message.id,
        category: 'unclear',
        severity: 'moderate',
        originalSentence: text,
        flaggedSegment: flagged,
        startIndex: hMatch.index,
        endIndex: hMatch.index + flagged.length,
        explanation: `Hedging phrase "${flagged}" weakens conviction and blurs your message.`,
        suggestedCorrection: '(state directly)',
      });
    }
  }

  for (const sentence of sentences) {
    const wordsInSentence = countWords(sentence, language);
    if (wordsInSentence >= 30 && !/[;:]/.test(sentence)) {
      errors.push({
        id: `${message.id}-runon-${sentence.slice(0, 12)}`,
        messageId: message.id,
        category: 'unclear',
        severity: 'moderate',
        originalSentence: sentence,
        flaggedSegment: sentence.slice(0, Math.min(48, sentence.length)) + '…',
        startIndex: text.indexOf(sentence),
        endIndex: Math.min(text.length, text.indexOf(sentence) + 48),
        explanation: `This sentence is ${wordsInSentence} words long. Splitting into two crisp sentences improves listener comprehension.`,
        suggestedCorrection: 'Break into two focused statements.',
      });
    }
  }

  const totalWords = countWords(text, language);
  if ((topic === 'interview' || topic === 'public_speaking') && totalWords > 0 && totalWords <= 3) {
    errors.push({
      id: `${message.id}-brief-fragment`,
      messageId: message.id,
      category: 'unclear',
      severity: 'moderate',
      originalSentence: text,
      flaggedSegment: text,
      startIndex: 0,
      endIndex: text.length,
      explanation: `In ${topic === 'interview' ? 'interviews' : 'public speaking'}, a ${totalWords}-word reply feels abrupt. Add a concrete reason or example.`,
      suggestedCorrection: `${text} — because [specific outcome or example].`,
    });
  }

  return errors;
}

function buildSentenceSuggestion(
  original: string,
  msgErrors: CommunicationError[],
  language: LanguageCode,
  topic: TopicCategory,
): SentenceSuggestion | null {
  let corrected = original.trim();
  if (!corrected) return null;

  const orderedErrors = [...msgErrors].sort(
    (a, b) => b.flaggedSegment.length - a.flaggedSegment.length,
  );

  for (const err of orderedErrors) {
    if (err.category === 'hesitation') {
      if (err.suggestedCorrection === '(pause silently)') {
        const rx = new RegExp(`\\b${escapeRegex(err.flaggedSegment)}\\b[,\\s]*`, 'gi');
        corrected = corrected.replace(rx, '');
      } else if (err.flaggedSegment === '...') {
        corrected = corrected.replace(/\.\.\./g, '.');
      } else {
        corrected = corrected.replace(err.flaggedSegment, err.suggestedCorrection);
      }
    } else if (err.category === 'grammar' || err.category === 'word_usage') {
      if (err.suggestedCorrection && !err.suggestedCorrection.startsWith('(')) {
        if (err.flaggedSegment === 'i') {
          corrected = corrected.replace(/\bi\b/g, err.suggestedCorrection);
        } else {
          const rx = new RegExp(escapeRegex(err.flaggedSegment), 'i');
          corrected = corrected.replace(rx, err.suggestedCorrection);
        }
      }
    }
  }

  corrected = corrected
    .replace(/\s{2,}/g, ' ')
    .replace(/\s+([,.!?])/g, '$1')
    .trim();

  if (language !== 'ja-JP' && language !== 'zh-CN' && corrected.length > 1) {
    corrected = corrected.charAt(0).toUpperCase() + corrected.slice(1);
    if (!/[.!?।]$/.test(corrected)) {
      corrected += '.';
    }
  }

  let elevated = corrected;
  if (language === 'en-US') {
    elevated = elevated
      .replace(/\bvery good\b/gi, 'compelling')
      .replace(/\bvery bad\b/gi, 'counterproductive')
      .replace(/\bbig problem\b/gi, 'critical bottleneck')
      .replace(/\bhelp\b/gi, 'enable')
      .replace(/\bthings\b/gi, 'priorities')
      .replace(/\bstuff\b/gi, 'details');

    if (topic === 'interview' && elevated.split(/\s+/).length < 9) {
      elevated = `${elevated.replace(/\.$/, '')}, which directly improved our team's execution speed.`;
    } else if (topic === 'public_speaking' && !/^(imagine|consider|first|the key)/i.test(elevated)) {
      elevated = `Here is the key takeaway: ${elevated.charAt(0).toLowerCase()}${elevated.slice(1)}`;
    }
  }

  const changed =
    corrected.toLowerCase() !== original.trim().toLowerCase() ||
    elevated.toLowerCase() !== original.trim().toLowerCase();

  if (!changed) return null;

  const primaryCat = msgErrors[0]?.category;
  const rationale =
    primaryCat === 'hesitation'
      ? 'Removes filler words and tightens delivery cadence.'
      : primaryCat === 'grammar'
        ? 'Fixes grammatical agreement and sharpens sentence structure.'
        : primaryCat === 'word_usage'
          ? 'Replaces non-idiomatic phrasing with crisp, natural word choice.'
          : 'Elevates tone and specificity for higher listener impact.';

  return {
    id: `sug-${Math.random().toString(36).slice(2, 8)}`,
    original: original.trim(),
    corrected,
    elevated,
    rationale,
  };
}

function clampScore(value: number): number {
  return Math.max(25, Math.min(99, Math.round(value)));
}

function getCefrAndReadiness(score: number): { cefrBand: string; readinessLabel: string } {
  if (score >= 90) return { cefrBand: 'C2 Mastery', readinessLabel: 'Executive Ready' };
  if (score >= 82) return { cefrBand: 'C1 Proficient', readinessLabel: 'Confident Communicator' };
  if (score >= 72) return { cefrBand: 'B2 Upper-Intermediate', readinessLabel: 'Strong & Clear' };
  if (score >= 60) return { cefrBand: 'B1 Intermediate', readinessLabel: 'Developing Fluency' };
  return { cefrBand: 'A2 Foundational', readinessLabel: 'Building Momentum' };
}

export function assessConversation(params: {
  messages: ConversationMessage[];
  language: LanguageCode;
  level: ProficiencyLevel;
  topic: TopicCategory;
}): AssessmentReport {
  const { messages, language, level, topic } = params;
  const userMessages = messages.filter((m) => m.sender === 'user' && m.text.trim().length > 0);

  if (userMessages.length === 0) {
    return {
      overallScore: 0,
      cefrBand: 'No Input',
      readinessLabel: 'Send at least one message to generate an assessment',
      summary: 'Start speaking or typing with your AI coach to receive real-time scoring and error analysis.',
      pronunciationSource: 'articulation_estimate',
      dimensions: { fluency: 0, confidence: 0, grammar: 0, vocabulary: 0, pronunciation: 0, clarity: 0 },
      errors: [],
      sentenceSuggestions: [],
      vocabularyUpgrades: [],
      strengths: [],
      weaknesses: [],
      actionDrills: [],
      stats: {
        userTurns: 0,
        totalWords: 0,
        uniqueWords: 0,
        lexicalDiversity: 0,
        averageWpm: 0,
        fillerCount: 0,
        voiceTurns: 0,
      },
    };
  }

  const allErrors: CommunicationError[] = [];
  const sentenceSuggestions: SentenceSuggestion[] = [];

  let totalWords = 0;
  const uniqueWordSet = new Set<string>();
  const voiceMessages = userMessages.filter((m) => m.telemetry?.inputMode === 'voice');
  const wpmSamples: number[] = [];
  const voiceConfSamples: number[] = [];

  for (const msg of userMessages) {
    const msgErrors = analyzeMessageErrors(msg, language, topic);
    allErrors.push(...msgErrors);

    const words = countWords(msg.text, language);
    totalWords += words;

    const normalizedTokens =
      language === 'ja-JP' || language === 'zh-CN'
        ? Array.from(msg.text.replace(/[\s\p{P}]/gu, ''))
        : msg.text
            .toLowerCase()
            .replace(/[^\p{L}\p{N}'-]+/gu, ' ')
            .split(/\s+/)
            .filter(Boolean);
    normalizedTokens.forEach((t) => uniqueWordSet.add(t));

    if (msg.telemetry?.wordsPerMinute && msg.telemetry.wordsPerMinute > 0) {
      wpmSamples.push(msg.telemetry.wordsPerMinute);
    }
    if (msg.telemetry?.recognitionConfidence && msg.telemetry.recognitionConfidence > 0) {
      voiceConfSamples.push(msg.telemetry.recognitionConfidence);
    }

    const suggestion = buildSentenceSuggestion(msg.text, msgErrors, language, topic);
    if (suggestion && sentenceSuggestions.length < 4) {
      sentenceSuggestions.push(suggestion);
    }
  }

  const grammarErrors = allErrors.filter((e) => e.category === 'grammar');
  const usageErrors = allErrors.filter((e) => e.category === 'word_usage');
  const hesitationErrors = allErrors.filter((e) => e.category === 'hesitation');
  const unclearErrors = allErrors.filter((e) => e.category === 'unclear');

  const uniqueWords = uniqueWordSet.size;
  const lexicalDiversity = totalWords > 0 ? uniqueWords / totalWords : 0;
  const avgWordsPerTurn = totalWords / userMessages.length;
  const averageWpm =
    wpmSamples.length > 0
      ? Math.round(wpmSamples.reduce((a, b) => a + b, 0) / wpmSamples.length)
      : Math.round(Math.min(148, 102 + avgWordsPerTurn * 1.4));

  const levelBaselineAdjustment =
    level === 'beginner' ? 4 : level === 'intermediate' ? 0 : -3;

  // Score Dimensions
  const fillerRatio = totalWords > 0 ? hesitationErrors.length / Math.max(1, totalWords / 12) : 0;
  const turnDepthBonus = Math.min(10, avgWordsPerTurn * 0.55);
  const wpmScorePenalty =
    wpmSamples.length > 0 && (averageWpm < 85 || averageWpm > 180) ? 7 : 0;

  const fluency = clampScore(
    80 + turnDepthBonus - fillerRatio * 9 - wpmScorePenalty + levelBaselineAdjustment,
  );

  const hedgePenalty = unclearErrors.filter((e) => e.id.includes('-hedge-')).length * 6;
  const briefPenalty = unclearErrors.filter((e) => e.id.includes('-brief-')).length * 8;
  const confidence = clampScore(
    83 + Math.min(8, userMessages.length * 2.2) - hedgePenalty - briefPenalty - hesitationErrors.length * 3.5 + levelBaselineAdjustment,
  );

  const grammarDensityPenalty = (grammarErrors.length / Math.max(1, userMessages.length)) * 11;
  const grammar = clampScore(93 - grammarDensityPenalty + levelBaselineAdjustment * 0.5);

  const ttrAdjusted = Math.min(1, lexicalDiversity + (totalWords > 50 ? 0.12 : 0));
  const vocabulary = clampScore(
    68 + ttrAdjusted * 28 - usageErrors.length * 5.5 + levelBaselineAdjustment * 0.5,
  );

  let pronunciationSource: AssessmentReport['pronunciationSource'] = 'articulation_estimate';
  let pronunciation: number;
  if (voiceConfSamples.length > 0) {
    pronunciationSource = voiceConfSamples.length === userMessages.length ? 'voice_capture' : 'hybrid';
    const avgVoiceConf = voiceConfSamples.reduce((a, b) => a + b, 0) / voiceConfSamples.length;
    pronunciation = clampScore(avgVoiceConf * 100 - hesitationErrors.length * 2.2);
  } else {
    pronunciation = clampScore(78 + Math.min(10, avgWordsPerTurn * 0.45) - hesitationErrors.length * 3);
  }

  const clarity = clampScore(
    90 - unclearErrors.length * 8.5 - usageErrors.length * 3.5 + Math.min(6, userMessages.length * 1.5),
  );

  const dimensions: DimensionScores = {
    fluency,
    confidence,
    grammar,
    vocabulary,
    pronunciation,
    clarity,
  };

  const overallScore = clampScore(
    fluency * 0.18 +
      confidence * 0.17 +
      grammar * 0.18 +
      vocabulary * 0.16 +
      pronunciation * 0.14 +
      clarity * 0.17,
  );

  const { cefrBand, readinessLabel } = getCefrAndReadiness(overallScore);

  // Vocabulary Upgrades
  const combinedUserText = userMessages.map((m) => m.text).join(' ');
  const vocabularyUpgrades: VocabularyUpgrade[] = [];
  if (language === 'en-US') {
    for (const rule of ENGLISH_VOCAB_UPGRADES) {
      if (rule.pattern.test(combinedUserText)) {
        vocabularyUpgrades.push({
          originalWord: rule.originalWord,
          upgradedOptions: rule.upgradedOptions,
          contextTip: rule.contextTip,
          exampleSentence: rule.exampleSentence,
        });
      }
    }
  }
  if (vocabularyUpgrades.length === 0) {
    vocabularyUpgrades.push({
      originalWord: language === 'en-US' ? 'Signposting Connectors' : 'Discourse Connectors',
      upgradedOptions:
        language === 'en-US'
          ? ['Consequently', 'In practice', 'Specifically']
          : ['Connectives', 'Transition Markers', 'Concrete Examples'],
      contextTip: 'Using crisp transitions makes multi-sentence answers sound effortlessly structured.',
      exampleSentence:
        language === 'en-US'
          ? 'Specifically, we trimmed review latency by automating early checks.'
          : LANGUAGE_MAP[language].starterHints[topic][0] ?? '',
    });
  }

  // Strengths & Weaknesses
  const dimEntries = Object.entries(dimensions) as Array<[keyof DimensionScores, number]>;
  const sortedDesc = [...dimEntries].sort((a, b) => b[1] - a[1]);
  const sortedAsc = [...dimEntries].sort((a, b) => a[1] - b[1]);

  const dimLabels: Record<keyof DimensionScores, string> = {
    fluency: 'Smooth conversational fluency and response depth',
    confidence: 'Assertive, direct delivery with minimal hedging',
    grammar: 'Strong grammatical control and sentence structure',
    vocabulary: 'Rich lexical variety and topic-appropriate phrasing',
    pronunciation:
      pronunciationSource === 'articulation_estimate'
        ? 'Clean phonetic pacing & rhythm (estimated from text)'
        : 'Clear vocal articulation captured by speech recognition',
    clarity: 'Concise, easy-to-follow ideas without run-on clutter',
  };

  const weakLabels: Record<keyof DimensionScores, string> = {
    fluency: 'Turn momentum and reducing mid-sentence pauses/fillers',
    confidence: 'Replacing tentative hedges ("kind of", "maybe") with direct claims',
    grammar: 'Consistent verb tense, articles, and subject-verb agreement',
    vocabulary: 'Upgrading generic adjectives/verbs into precise words',
    pronunciation: 'Enunciating consonant endings and maintaining steady pace',
    clarity: 'Breaking long sentences into concise 12–18 word statements',
  };

  const strengths = sortedDesc.slice(0, 2).map(([key]) => dimLabels[key]);
  const weaknesses = sortedAsc.slice(0, 2).map(([key]) => weakLabels[key]);

  // Ensure at least 1 helpful sentence rewrite even on clean input
  if (sentenceSuggestions.length === 0 && userMessages[0]) {
    const firstText = userMessages[0].text.trim();
    sentenceSuggestions.push({
      id: 'sug-polish-1',
      original: firstText,
      corrected: firstText,
      elevated:
        language === 'en-US'
          ? `To put it succinctly: ${firstText.charAt(0).toLowerCase()}${firstText.slice(1)}`
          : firstText,
      rationale: 'Your core sentence was grammatically sound; adding a crisp framing opener adds executive polish.',
    });
  }

  // Practical Drills targeting lowest dimensions
  const drillLibrary: Record<keyof DimensionScores, Omit<ActionDrill, 'id'>> = {
    fluency: {
      title: '60-Second Silent Pause Drill',
      focusDimension: 'fluency',
      durationLabel: '4 min',
      instruction:
        'Answer a prompt aloud and deliberately replace every urge to say "um", "like", or "so" with a calm 0.5-second silent breath.',
      recommendedTopic: 'daily',
    },
    confidence: {
      title: 'Zero-Hedge Power Opening',
      focusDimension: 'confidence',
      durationLabel: '5 min',
      instruction:
        'Start three consecutive responses with a decisive verb or claim ("I led…", "The core reason is…") without "maybe", "I guess", or "sort of".',
      recommendedTopic: 'public_speaking',
    },
    grammar: {
      title: 'Tense & Article Anchor Check',
      focusDimension: 'grammar',
      durationLabel: '5 min',
      instruction:
        'Tell a 4-sentence story strictly in past tense, pausing after each sentence to verify subject-verb agreement and articles.',
      recommendedTopic: 'interview',
    },
    vocabulary: {
      title: 'Precision Verb Swap',
      focusDimension: 'vocabulary',
      durationLabel: '4 min',
      instruction:
        'Ban "good", "bad", "very", and "things" for one full conversation—force concrete nouns and high-impact verbs.',
      recommendedTopic: 'interview',
    },
    pronunciation: {
      title: 'Paced Articulation Readback',
      focusDimension: 'pronunciation',
      durationLabel: '3 min',
      instruction:
        'Use Voice Mode at ~120 WPM and replay the coach’s elevated sentences, shadowing their cadence word-for-word.',
      recommendedTopic: 'public_speaking',
    },
    clarity: {
      title: 'Two-Sentence Rule Practice',
      focusDimension: 'clarity',
      durationLabel: '4 min',
      instruction:
        'Limit each turn to two crisp sentences under 18 words each: Sentence 1 = main answer, Sentence 2 = concrete proof.',
      recommendedTopic: 'social',
    },
  };

  const actionDrills: ActionDrill[] = sortedAsc.slice(0, 3).map(([dim], idx) => ({
    id: `drill-${dim}-${idx}`,
    ...drillLibrary[dim],
  }));

  const summary =
    allErrors.length === 0
      ? `Clean ${userMessages.length}-turn session in ${LANGUAGE_MAP[language].name} with ${readinessLabel.toLowerCase()} delivery (${overallScore}/100).`
      : `Completed ${userMessages.length} turns in ${LANGUAGE_MAP[language].name} scoring ${overallScore}/100 (${cefrBand}). Detected ${allErrors.length} improvement point${allErrors.length === 1 ? '' : 's'} with tailored rewrites ready below.`;

  return {
    overallScore,
    cefrBand,
    readinessLabel,
    summary,
    pronunciationSource,
    dimensions,
    errors: allErrors,
    sentenceSuggestions,
    vocabularyUpgrades: vocabularyUpgrades.slice(0, 4),
    strengths,
    weaknesses,
    actionDrills,
    stats: {
      userTurns: userMessages.length,
      totalWords,
      uniqueWords,
      lexicalDiversity: Number(lexicalDiversity.toFixed(2)),
      averageWpm,
      fillerCount: hesitationErrors.length,
      voiceTurns: voiceMessages.length,
    },
  };
}
