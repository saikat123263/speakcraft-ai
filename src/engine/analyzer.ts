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
    id: 'en-missing-apostrophe',
    regex: /\b(dont|cant|wont|didnt|doesnt|isnt|arent|wasnt|werent|havent|hasnt|im|ive)\b/gi,
    category: 'grammar',
    severity: 'minor',
    explanation: 'Add an apostrophe for standard contractions.',
    replaceWith: (m) => {
      const map: Record<string, string> = {
        dont: "don't",
        cant: "can't",
        wont: "won't",
        didnt: "didn't",
        doesnt: "doesn't",
        isnt: "isn't",
        arent: "aren't",
        wasnt: "wasn't",
        werent: "weren't",
        havent: "haven't",
        hasnt: "hasn't",
        im: "I'm",
        ive: "I've",
      };
      const fixed = map[m.toLowerCase()] ?? m;
      return m[0] === m[0].toUpperCase() && !fixed.startsWith('I')
        ? fixed.charAt(0).toUpperCase() + fixed.slice(1)
        : fixed;
    },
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
    id: 'en-am-agree',
    regex: /\b(I am|I'm)\s+(agree|belong|depend|work here every)\b/gi,
    category: 'grammar',
    severity: 'key_fix',
    explanation: 'Action/stative verbs like "agree" or "belong" do not take "am" ("I agree", not "I am agree").',
    replaceWith: (m) => {
      const verb = m.split(/\s+/).slice(-1)[0];
      return `I ${verb.toLowerCase()}`;
    },
    languages: ['en-US'],
  },
  {
    id: 'en-can-able',
    regex: /\b(can|could)\s+able\s+to\b/gi,
    category: 'grammar',
    severity: 'moderate',
    explanation: 'Use either "can / could" or "am / was able to"—never combine both.',
    replaceWith: (m) => (/^could/i.test(m) ? 'could' : 'can'),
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
    id: 'en-sv-plural-was',
    regex: /\b(they|we|you|people)\s+(was|is|has)\b/gi,
    category: 'grammar',
    severity: 'key_fix',
    explanation: 'Plural subjects and "you" take "were", "are", or "have".',
    replaceWith: (m) => {
      const [subj, verb] = m.split(/\s+/);
      const v = verb.toLowerCase();
      const map: Record<string, string> = { was: 'were', is: 'are', has: 'have' };
      return `${subj} ${map[v] ?? v}`;
    },
    languages: ['en-US'],
  },
  {
    id: 'en-everyone-are',
    regex: /\b(everyone|everybody|someone|somebody|anyone|nobody)\s+(are|were|have)\b/gi,
    category: 'grammar',
    severity: 'moderate',
    explanation: 'Indefinite pronouns like "everyone" and "someone" are singular ("is", "was", "has").',
    replaceWith: (m) => {
      const [subj, verb] = m.split(/\s+/);
      const map: Record<string, string> = { are: 'is', were: 'was', have: 'has' };
      return `${subj} ${map[verb.toLowerCase()] ?? verb}`;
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
    id: 'en-past-cue-present',
    regex: /\b(yesterday|last\s+week|last\s+month|last\s+year)\s+I\s+(go|see|come|eat|make|take)\b/gi,
    category: 'grammar',
    severity: 'moderate',
    explanation: 'Past time markers ("yesterday", "last week") require a past-tense verb.',
    replaceWith: (m) => {
      const parts = m.split(/\s+/);
      const verb = parts[parts.length - 1].toLowerCase();
      const pastMap: Record<string, string> = {
        go: 'went',
        see: 'saw',
        come: 'came',
        eat: 'ate',
        make: 'made',
        take: 'took',
      };
      return `${parts.slice(0, -1).join(' ')} ${pastMap[verb] ?? verb}`;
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
    regex: /\b(informations|advices|equipments|furnitures|knowledges|luggages|staffs|peoples)\b/gi,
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
    id: 'es-mas-mejor',
    regex: /\bm[aá]s\s+mejor\b/gi,
    category: 'grammar',
    severity: 'moderate',
    explanation: 'Use "mejor" on its own instead of "más mejor".',
    replaceWith: 'mejor',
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
    id: 'fr-plus-mieux',
    regex: /\bplus\s+mieux\b/gi,
    category: 'grammar',
    severity: 'moderate',
    explanation: 'Use "mieux" without "plus".',
    replaceWith: 'mieux',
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
    pattern: /\bnice\b/i,
    originalWord: 'nice',
    upgradedOptions: ['thoughtful', 'engaging', 'well-crafted'],
    contextTip: 'Swap generic "nice" for a word that describes *what* stood out.',
    exampleSentence: 'Her opening story was remarkably engaging.',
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
  /\b(something\s+like\s+that|things\s+like\s+that|and\s+stuff\s+like\s+that)\b/gi,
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

function findSentenceWithOffset(
  sentences: string[],
  fullText: string,
  matchStartInFullText: number,
  matchLength: number,
): { sentence: string; localStart: number; localEnd: number } {
  let cursor = 0;
  for (const s of sentences) {
    const pos = fullText.indexOf(s, cursor);
    if (pos !== -1) {
      const end = pos + s.length;
      if (matchStartInFullText >= pos && matchStartInFullText < end) {
        const localStart = matchStartInFullText - pos;
        const localEnd = Math.min(s.length, localStart + matchLength);
        return { sentence: s, localStart, localEnd };
      }
      cursor = end;
    }
  }
  return {
    sentence: fullText,
    localStart: Math.max(0, matchStartInFullText),
    localEnd: Math.min(fullText.length, matchStartInFullText + matchLength),
  };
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
      const loc = findSentenceWithOffset(sentences, text, match.index, flagged.length);

      errors.push({
        id: `${message.id}-${rule.id}-${match.index}`,
        messageId: message.id,
        category: rule.category,
        severity: rule.severity,
        originalSentence: loc.sentence,
        flaggedSegment: flagged,
        startIndex: loc.localStart,
        endIndex: loc.localEnd,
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
      const loc = findSentenceWithOffset(sentences, text, match.index, flagged.length);
      errors.push({
        id: `${message.id}-filler-${match.index}`,
        messageId: message.id,
        category: 'hesitation',
        severity: 'minor',
        originalSentence: loc.sentence,
        flaggedSegment: flagged,
        startIndex: loc.localStart,
        endIndex: loc.localEnd,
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
    const loc = findSentenceWithOffset(sentences, text, repeatMatch.index, flagged.length);
    errors.push({
      id: `${message.id}-repeat-${repeatMatch.index}`,
      messageId: message.id,
      category: 'hesitation',
      severity: 'moderate',
      originalSentence: loc.sentence,
      flaggedSegment: flagged,
      startIndex: loc.localStart,
      endIndex: loc.localEnd,
      explanation: `Repeated word "${repeatMatch[1]}" indicates a mid-sentence hesitation.`,
      suggestedCorrection: repeatMatch[1],
    });
  }

  // Ellipsis hesitation pauses
  if (text.includes('...')) {
    const idx = text.indexOf('...');
    const loc = findSentenceWithOffset(sentences, text, idx, 3);
    errors.push({
      id: `${message.id}-ellipsis-${idx}`,
      messageId: message.id,
      category: 'hesitation',
      severity: 'minor',
      originalSentence: loc.sentence,
      flaggedSegment: '...',
      startIndex: loc.localStart,
      endIndex: loc.localEnd,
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
      const loc = findSentenceWithOffset(sentences, text, hMatch.index, flagged.length);
      errors.push({
        id: `${message.id}-hedge-${hMatch.index}`,
        messageId: message.id,
        category: 'unclear',
        severity: 'moderate',
        originalSentence: loc.sentence,
        flaggedSegment: flagged,
        startIndex: loc.localStart,
        endIndex: loc.localEnd,
        explanation: `Hedging phrase "${flagged}" weakens conviction and blurs your message.`,
        suggestedCorrection: '(state directly)',
      });
    }
  }

  for (const sentence of sentences) {
    const wordsInSentence = countWords(sentence, language);
    if (wordsInSentence >= 28 && !/[;:]/.test(sentence)) {
      errors.push({
        id: `${message.id}-runon-${sentence.slice(0, 12)}`,
        messageId: message.id,
        category: 'unclear',
        severity: 'moderate',
        originalSentence: sentence,
        flaggedSegment: sentence.slice(0, Math.min(48, sentence.length)),
        startIndex: 0,
        endIndex: Math.min(sentence.length, 48),
        explanation: `This sentence is ${wordsInSentence} words long. Splitting into two crisp sentences improves listener comprehension.`,
        suggestedCorrection: 'Break into two focused statements.',
      });
    }
  }

  const totalWords = countWords(text, language);
  const isGreeting = /^(hi|hello|hey|good morning|good afternoon|hola|bonjour|hallo|namaste|नमस्ते|নমস্কার|こんにちは|你好)[!.,\s]*$/i.test(
    text.trim(),
  );
  if (
    !isGreeting &&
    (topic === 'interview' || topic === 'public_speaking') &&
    totalWords > 0 &&
    totalWords <= 3
  ) {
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
  const trimmed = original.trim();
  if (!trimmed) return null;

  let corrected = trimmed;

  // Apply longest flagged segments first so multi-word fixes ("i goes" -> "I go") win over single-word ("i" -> "I")
  const orderedErrors = [...msgErrors].sort(
    (a, b) => b.flaggedSegment.length - a.flaggedSegment.length,
  );

  for (const err of orderedErrors) {
    if (err.category === 'hesitation') {
      if (err.suggestedCorrection === '(pause silently)') {
        const isLatin = /^[a-zA-Z\s']+$/.test(err.flaggedSegment);
        const rx = isLatin
          ? new RegExp(`\\b${escapeRegex(err.flaggedSegment)}\\b[,\\s]*`, 'gi')
          : new RegExp(`${escapeRegex(err.flaggedSegment)}[、,\\s]*`, 'g');
        corrected = corrected.replace(rx, ' ');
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
    .replace(/^,\s*/, '')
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
      .replace(/\bnice\b/gi, 'thoughtful')
      .replace(/\bhelp\b/gi, 'enable')
      .replace(/\bthings\b/gi, 'priorities')
      .replace(/\bstuff\b/gi, 'details');

    const wordLen = elevated.split(/\s+/).length;
    const isSimpleGreeting = /^(hi|hello|hey|good morning|good afternoon)/i.test(elevated);

    if (!isSimpleGreeting && topic === 'interview' && wordLen < 9) {
      elevated = `${elevated.replace(/\.$/, '')}, which directly accelerated our team's results.`;
    } else if (!isSimpleGreeting && topic === 'public_speaking' && wordLen >= 5 && !/^(imagine|consider|first|the key|here)/i.test(elevated)) {
      const firstWord = elevated.split(/\s+/)[0];
      const keepCap = firstWord === 'I' || firstWord === "I'm" || firstWord === "I've";
      const body = keepCap ? elevated : `${elevated.charAt(0).toLowerCase()}${elevated.slice(1)}`;
      elevated = `The key takeaway is this: ${body}`;
    }
  }

  const changed =
    corrected.toLowerCase() !== trimmed.toLowerCase() ||
    elevated.toLowerCase() !== trimmed.toLowerCase();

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
    original: trimmed,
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
  if (score >= 70) return { cefrBand: 'B2 Upper-Intermediate', readinessLabel: 'Strong & Clear' };
  if (score >= 58) return { cefrBand: 'B1 Intermediate', readinessLabel: 'Developing Fluency' };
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
    level === 'beginner' ? 3 : level === 'intermediate' ? 0 : -2;

  // Calibrated scoring factoring in BOTH error density per 15 words AND response depth maturity
  const wordsUnit = Math.max(1, totalWords / 15);
  const depthMaturity = Math.min(1, totalWords / 26); // short <26 word sessions get capped bonus
  const multiTurnBonus = Math.min(8, (userMessages.length - 1) * 2.8);

  const fillerDensity = hesitationErrors.length / wordsUnit;
  const grammarDensity = grammarErrors.length / wordsUnit;
  const usageDensity = usageErrors.length / wordsUnit;
  const unclearDensity = unclearErrors.length / wordsUnit;

  const wpmPenalty =
    wpmSamples.length > 0 && (averageWpm < 85 || averageWpm > 180) ? 7 : 0;

  const fluency = clampScore(
    72 + depthMaturity * 14 + multiTurnBonus - fillerDensity * 10 - wpmPenalty + levelBaselineAdjustment,
  );

  const hedgePenalty = unclearErrors.filter((e) => e.id.includes('-hedge-')).length * 7;
  const briefPenalty = unclearErrors.filter((e) => e.id.includes('-brief-')).length * 10;
  const confidence = clampScore(
    74 + depthMaturity * 12 + multiTurnBonus - hedgePenalty - briefPenalty - hesitationErrors.length * 5 + levelBaselineAdjustment,
  );

  const grammar = clampScore(
    94 - grammarDensity * 14 - (grammarErrors.length > 0 ? 4 : 0) + levelBaselineAdjustment * 0.5,
  );

  // Prevent short 10-word answers from scoring 90+ vocabulary just from high TTR
  const vocabulary = clampScore(
    62 + lexicalDiversity * 18 * depthMaturity + Math.min(12, uniqueWords * 0.35) - usageDensity * 9 + levelBaselineAdjustment * 0.5,
  );

  let pronunciationSource: AssessmentReport['pronunciationSource'] = 'articulation_estimate';
  let pronunciation: number;
  if (voiceConfSamples.length > 0) {
    pronunciationSource = voiceConfSamples.length === userMessages.length ? 'voice_capture' : 'hybrid';
    const avgVoiceConf = voiceConfSamples.reduce((a, b) => a + b, 0) / voiceConfSamples.length;
    pronunciation = clampScore(avgVoiceConf * 98 - hesitationErrors.length * 2.5);
  } else {
    pronunciation = clampScore(70 + depthMaturity * 12 - hesitationErrors.length * 4 - grammarDensity * 2);
  }

  const clarity = clampScore(
    86 + depthMaturity * 6 - unclearDensity * 11 - usageDensity * 6 - grammarDensity * 4,
  );

  const dimensions: DimensionScores = {
    fluency,
    confidence,
    grammar,
    vocabulary,
    pronunciation,
    clarity,
  };

  const dimensionReasons: Record<keyof DimensionScores, string> = {
    fluency: `${userMessages.length} turn${userMessages.length === 1 ? '' : 's'} (${avgWordsPerTurn.toFixed(0)} words/turn) with ${hesitationErrors.length} filler/pause cue${hesitationErrors.length === 1 ? '' : 's'}.`,
    confidence: `${unclearErrors.filter((e) => e.id.includes('-hedge-')).length} hedging phrase${unclearErrors.filter((e) => e.id.includes('-hedge-')).length === 1 ? '' : 's'} and ${hesitationErrors.length} hesitation marker${hesitationErrors.length === 1 ? '' : 's'} detected.`,
    grammar: `${grammarErrors.length} grammar issue${grammarErrors.length === 1 ? '' : 's'} across ${totalWords} word${totalWords === 1 ? '' : 's'}.`,
    vocabulary: `${uniqueWords} unique word${uniqueWords === 1 ? '' : 's'} (${Math.round(lexicalDiversity * 100)}% lexical diversity), ${usageErrors.length} word-choice issue${usageErrors.length === 1 ? '' : 's'}.`,
    pronunciation:
      pronunciationSource === 'articulation_estimate'
        ? 'Text mode active — estimated from pacing & phrasing flow. Enable Voice Mic for live capture.'
        : `Measured from Web Speech recognition confidence across ${voiceConfSamples.length} voice turn${voiceConfSamples.length === 1 ? '' : 's'}.`,
    clarity: `${unclearErrors.length} clarity/run-on issue${unclearErrors.length === 1 ? '' : 's'} and ${usageErrors.length} collocation tweak${usageErrors.length === 1 ? '' : 's'}.`,
  };

  const overallScore = clampScore(
    fluency * 0.18 +
      confidence * 0.17 +
      grammar * 0.19 +
      vocabulary * 0.16 +
      pronunciation * 0.13 +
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

  if (sentenceSuggestions.length === 0 && userMessages[0]) {
    const firstText = userMessages[0].text.trim();
    const isGreeting = /^(hi|hello|hey|good morning|good afternoon)/i.test(firstText);
    sentenceSuggestions.push({
      id: 'sug-polish-1',
      original: firstText,
      corrected: firstText,
      elevated:
        language === 'en-US' && !isGreeting
          ? `Specifically, ${firstText.charAt(0) === 'I' ? firstText : firstText.charAt(0).toLowerCase() + firstText.slice(1)}`
          : firstText,
      rationale:
        isGreeting
          ? 'Clean greeting! Next time, follow your opener with one concrete sentence about your goal or scenario.'
          : 'Your sentence was grammatically clean; adding a concise signposting opener sharpens executive presence.',
    });
  }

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
    dimensionReasons,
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
