import { Scenario, TopicCategory } from '../types/communication';

export interface TopicCategoryMeta {
  id: TopicCategory;
  label: string;
  shortLabel: string;
  description: string;
  accentHex: string;
}

export const TOPIC_CATEGORIES: TopicCategoryMeta[] = [
  {
    id: 'daily',
    label: 'Daily Conversation',
    shortLabel: 'Daily Life',
    description: 'Cafés, travel hiccups, errands, and warm everyday small talk.',
    accentHex: '#0D9488',
  },
  {
    id: 'interview',
    label: 'Job Interviews',
    shortLabel: 'Interviews',
    description: 'STAR storytelling, leadership examples, weaknesses, and role fit.',
    accentHex: '#E85D3F',
  },
  {
    id: 'public_speaking',
    label: 'Public Speaking',
    shortLabel: 'Public Speaking',
    description: 'Keynote hooks, elevator pitches, Q&A defense, and vocal presence.',
    accentHex: '#4F46E5',
  },
  {
    id: 'social',
    label: 'Social Communication',
    shortLabel: 'Social & Networking',
    description: 'Event networking, tactful disagreement, and active-listening rapport.',
    accentHex: '#D97706',
  },
];

export const SCENARIOS: Scenario[] = [
  {
    id: 'daily-cafe-catchup',
    category: 'daily',
    title: 'Café Catch-Up & Nuanced Requests',
    subtitle: 'Natural warmth, clear preferences, and spontaneous follow-ups',
    description: 'Practice sounding relaxed yet articulate in everyday conversations and hospitality interactions.',
    goal: 'Respond with natural phrasing, zero filler clutter, and clear follow-up questions.',
    recommendedCharacterId: 'sofia',
    evaluationFocus: ['Natural conversational flow', 'Polite specificity', 'Low hesitation'],
    prompts: {
      'en-US': [
        'Describe how your week has been going and ask a question back.',
        'Order something customized while politely checking ingredients.',
      ],
    },
  },
  {
    id: 'daily-travel-resolve',
    category: 'daily',
    title: 'Resolving a Travel Delay Calmly',
    subtitle: 'Problem-solving under mild stress with polite clarity',
    description: 'Navigate a missed connection or hotel booking issue clearly without sounding flustered.',
    goal: 'State the problem concisely, propose an option, and confirm next steps.',
    recommendedCharacterId: 'kenji',
    evaluationFocus: ['Concise problem framing', 'Calm tone', 'Accurate verb tense'],
  },
  {
    id: 'interview-behavioral-star',
    category: 'interview',
    title: 'Behavioral Interview (STAR Method)',
    subtitle: 'Situation, Task, Action, and measurable Result',
    description: 'Practice answering high-stakes behavioral questions with concrete outcomes instead of vague generalities.',
    goal: 'Deliver structured 2–4 sentence answers with clear action verbs and metrics.',
    recommendedCharacterId: 'elena',
    evaluationFocus: ['Structured clarity', 'Strong action vocabulary', 'Confident phrasing'],
  },
  {
    id: 'interview-role-pitch',
    category: 'interview',
    title: 'Executive "Tell Me About Yourself"',
    subtitle: 'Present-Past-Future positioning in 60 seconds',
    description: 'Craft a compelling career narrative that connects your experience directly to the target role.',
    goal: 'Avoid rambling sentences and highlight two tangible wins clearly.',
    recommendedCharacterId: 'marcus',
    evaluationFocus: ['Vocal momentum', 'Precision of vocabulary', 'Conciseness'],
  },
  {
    id: 'public-keynote-hook',
    category: 'public_speaking',
    title: 'Keynote Opening & Elevator Pitch',
    subtitle: 'Commanding attention in the first 15 seconds',
    description: 'Practice opening a talk or product demo with a vivid hook, clean signposting, and deliberate pacing.',
    goal: 'Eliminate hedging phrases ("kind of", "sort of") and land a memorable core thesis.',
    recommendedCharacterId: 'marcus',
    evaluationFocus: ['Zero hedging', 'Strong imagery & clarity', 'Confident pacing'],
  },
  {
    id: 'public-tough-qa',
    category: 'public_speaking',
    title: 'Handling Skeptical Audience Q&A',
    subtitle: 'Bridge tough questions back to clear evidence',
    description: 'Respond with poise when an audience member challenges your assumptions on stage.',
    goal: 'Acknowledge the question cleanly, give one focused reason, and offer a concrete example.',
    recommendedCharacterId: 'elena',
    evaluationFocus: ['Composure under pressure', 'Logical transitions', 'Word choice precision'],
  },
  {
    id: 'social-networking-mixer',
    category: 'social',
    title: 'Conference Networking & Rapport',
    subtitle: 'Move past clichés into memorable human connection',
    description: 'Start engaging conversations with new peers and keep dialogue balanced with curious questions.',
    goal: 'Share a crisp intro and ask open-ended follow-ups naturally.',
    recommendedCharacterId: 'sofia',
    evaluationFocus: ['Warm curiosity', 'Balanced turn length', 'Natural idioms'],
  },
  {
    id: 'social-tactful-disagree',
    category: 'social',
    title: 'Tactful Disagreement in a Group',
    subtitle: 'Expressing a different viewpoint without friction',
    description: 'Practice validating another person’s perspective before introducing an alternative angle clearly.',
    goal: 'Use respectful bridging phrases without softening your point into uncertainty.',
    recommendedCharacterId: 'kenji',
    evaluationFocus: ['Balanced diplomacy', 'Clear reasoning', 'Steady cadence'],
  },
];

export const SCENARIO_MAP: Record<string, Scenario> = Object.fromEntries(
  SCENARIOS.map((s) => [s.id, s]),
);
