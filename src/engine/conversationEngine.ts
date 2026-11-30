import { CHARACTER_MAP } from '../data/characters';
import { LANGUAGE_MAP } from '../data/languages';
import { SCENARIO_MAP } from '../data/scenarios';
import {
  AssessmentReport,
  CharacterExpression,
  ConversationMessage,
  LanguageCode,
  ProficiencyLevel,
  TopicCategory,
} from '../types/communication';
import { analyzeMessageErrors, assessConversation } from './analyzer';

export interface CoachReplyResult {
  replyText: string;
  expression: CharacterExpression;
  coachingNote?: string;
  engineUsed: 'built-in' | 'gemini-4-hydrogen';
  interactionId?: string;
}

type UserIntent =
  | 'greeting'
  | 'help_request'
  | 'question'
  | 'short_reply'
  | 'substantive_turn';

const SCENARIO_STAGE_LINES: Record<string, string[]> = {
  'daily-cafe-catchup': [
    'That sounds lovely! To keep the café chat flowing naturally, tell me one small highlight from your day and ask what I have been up to.',
    'Nice natural rhythm. Imagine the barista asks how you want your drink customized—practice making a polite, specific request.',
    'Great warmth! Let us wrap up this catch-up cleanly as if you are heading out to your next errand.',
  ],
  'daily-travel-resolve': [
    'Understood—staying calm helps a lot in travel hiccups. Now state clearly what alternative option works best for you (next train, refund, or seat change).',
    'Very clear! Suppose the agent offers an option two hours later than you hoped—how do you politely ask if anything earlier is available?',
    'Well handled. Confirm the final plan and thank them concisely so the interaction ends smoothly.',
  ],
  'interview-behavioral-star': [
    'Good context so far. Now zoom in on the *Action* part of STAR: what specific decision or trade-off did you personally own?',
    'That makes your contribution much clearer. How did you measure the *Result*—can you share one concrete outcome, metric, or reaction from stakeholders?',
    'Great—let me ask one sharp follow-up: if that exact situation happened again next quarter, what one thing would you refine?',
  ],
  'interview-role-pitch': [
    'Strong opening! Now connect your past experience to *why this specific role* excites you in one focused sentence.',
    'Crisp positioning. If I ask what sets your working style apart from other candidates, how would you sum it up in two confident sentences?',
    'Solid close. Finish with one thoughtful question you would ask the hiring manager.',
  ],
  'public-keynote-hook': [
    'Great hook energy! Now bridge from that opening into your core thesis—state the single idea you want the audience to remember in one sentence.',
    'Clear thesis! Paint one quick real-world example or number so the room feels why this matters right now.',
    'Powerful momentum. Give me your closing call to action—make the final five words land cleanly.',
  ],
  'public-tough-qa': [
    'Composure under pressure is key here. Acknowledge the audience member’s concern directly, then state your strongest piece of evidence.',
    'Well bridged! Suppose they follow up asking about cost or timeline risks—answer in two direct sentences without hedging.',
    'Great poise. Wrap up your Q&A answer by tying back to the main goal of your talk.',
  ],
  'social-networking-mixer': [
    'Friendly and approachable! Now keep the rapport effortless: ask an open-ended question about what brought the other person here today.',
    'Great conversational balance. Share one quick story about what you are working on without turning it into a formal pitch.',
    'Natural flow! Practice wrapping up warmly and suggesting staying in touch.',
  ],
  'social-tactful-disagree': [
    'Thoughtful nuance. Validate one strong part of the other person’s point first, then introduce your alternative angle calmly.',
    'Very diplomatic! How would you propose a small low-risk test or compromise so everyone moves forward together?',
    'Cleanly resolved. Summarize the shared agreement in one concise sentence.',
  ],
};

const FOLLOW_UP_BANK: Record<
  LanguageCode,
  Record<TopicCategory, string[]>
> = {
  'en-US': {
    daily: SCENARIO_STAGE_LINES['daily-cafe-catchup'],
    interview: SCENARIO_STAGE_LINES['interview-behavioral-star'],
    public_speaking: SCENARIO_STAGE_LINES['public-keynote-hook'],
    social: SCENARIO_STAGE_LINES['social-networking-mixer'],
  },
  'es-ES': {
    daily: [
      '¡Muy bien! Me gustó tu naturalidad. ¿Qué detalle concreto de ese momento destacarías si se lo contaras a un buen amigo?',
      'Buen ritmo. Ahora hazme una pregunta breve para mantener la conversación fluida.',
    ],
    interview: [
      'Buen comienzo. Profundicemos: ¿cuál fue la decisión más difícil que tomaste tú personalmente y qué resultado medible lograste?',
      'Interesante. Si tuvieras que resumir tu mayor aprendizaje de esa experiencia en dos frases claras, ¿cómo lo dirías?',
    ],
    public_speaking: [
      'Buena presencia. Imagina que alguien del público duda de tu propuesta: responde en dos frases directas con un ejemplo real.',
      'Excelente. Cierra tu idea con una frase final memorable que invite a la acción.',
    ],
    social: [
      'Qué forma tan cercana de expresarlo. ¿Cómo devolverías ahora la pregunta para conocer la opinión de la otra persona?',
      'Muy buen tono. Si alguien opinara distinto, ¿cómo responderías con respeto pero con seguridad?',
    ],
  },
  'fr-FR': {
    daily: [
      'Très naturel ! Quel détail précis vous a le plus marqué dans cette situation ?',
      'Beau rythme. Comment relanceriez-vous la discussion avec une question ouverte ?',
    ],
    interview: [
      'Bonne base. Quelle a été votre action personnelle la plus décisive et quel résultat concret avez-vous obtenu ?',
      'Intéressant. Avec le recul, qu’auriez-vous amélioré dans votre approche ?',
    ],
    public_speaking: [
      'Belle énergie ! Donnez maintenant un exemple court et concret pour ancrer votre idée auprès du public.',
      'Très clair. Terminez votre intervention par une phrase de conclusion percutante.',
    ],
    social: [
      'C’est très fluide. Quelle question poseriez-vous ensuite pour montrer votre intérêt ?',
      'Excellente nuance. Comment exprimeriez-vous un avis différent avec tact ?',
    ],
  },
  'de-DE': {
    daily: [
      'Sehr schön formuliert! Welches Detail aus dieser Situation würden Sie besonders hervorheben?',
      'Gutes Tempo. Welche Anschlussfrage würden Sie mir in diesem Gespräch jetzt stellen?',
    ],
    interview: [
      'Guter Einstieg. Was war dabei die größte Hürde und welches konkrete Ergebnis konnten Sie messen?',
      'Verstanden. Was würden Sie rückblickend beim nächsten Mal noch strukturierter angehen?',
    ],
    public_speaking: [
      'Starker Auftakt! Nennen Sie jetzt ein konkretes Beispiel, damit Ihr Kerngedanke sofort greifbar wird.',
      'Klar auf den Punkt gebracht. Wie lautet Ihr abschließender Appell an das Publikum?',
    ],
    social: [
      'Sehr sympathisch! Wie würden Sie das Gespräch jetzt elegant auf Ihr Gegenüber lenken?',
      'Guter Punkt. Wie würden Sie höflich widersprechen, ohne unsicher zu klingen?',
    ],
  },
  'ja-JP': {
    daily: [
      'とても自然ですね！その中で特に印象に残った場面をもう少し詳しく教えていただけますか？',
      '良いリズムです。次に私へ質問を一つ返してみると、さらに会話が広がりますよ。',
    ],
    interview: [
      '素晴らしい導入です。その経験の中で最も難しかった課題と、ご自身が取った具体的な行動を教えてください。',
      'なるほど。その結果、チームや数字にはどのような変化がありましたか？',
    ],
    public_speaking: [
      'とても伝わりやすいです！聴衆の記憶に残る具体的なエピソードを一文だけ足してみましょう。',
      '説得力があります。最後に短いまとめの一言で力強く締めくくってみてください。',
    ],
    social: [
      '丁寧で温かい話し方ですね。相手の意見を引き出すために、どんな質問を続けますか？',
      '落ち着いた印象です。もし意見が異なるときは、どのように優しく伝えますか？',
    ],
  },
  'hi-IN': {
    daily: [
      'बहुत बढ़िया! इसमें सबसे दिलचस्प पल कौन-सा था? थोड़ा और विस्तार से बताइए।',
      'अच्छा प्रवाह है। अब बातचीत आगे बढ़ाने के लिए मुझसे एक सहज सवाल पूछिए।',
    ],
    interview: [
      'अच्छी शुरुआत! उस परिस्थिति में सबसे बड़ी चुनौती क्या थी और आपने व्यक्तिगत रूप से क्या निर्णय लिया?',
      'बहुत स्पष्ट। इसका परिणाम क्या रहा—क्या आप कोई ठोस प्रभाव या सीख साझा कर सकते हैं?',
    ],
    public_speaking: [
      'शानदार ऊर्जा! अब श्रोताओं का ध्यान पक्का करने के लिए एक छोटा उदाहरण या आँकड़ा जोड़िए।',
      'प्रभावशाली बात कही आपने। अब अपने विचार को एक यादगार अंतिम वाक्य के साथ समाप्त कीजिए।',
    ],
    social: [
      'आपका अंदाज़ बहुत सहज है। अब सामने वाले की राय जानने के लिए आप क्या पूछेंगे?',
      'अच्छा दृष्टिकोण। अगर कोई आपसे असहमत हो, तो आप विनम्रता से अपनी बात कैसे रखेंगे?',
    ],
  },
  'bn-IN': {
    daily: [
      'দারুণ বলেছেন! এই ঘটনার কোন অংশটা আপনার সবচেয়ে ভালো লেগেছে? একটু বিস্তারিত বলুন তো।',
      'বেশ সাবলীল! এবার কথাটা এগিয়ে নিতে আমাকে একটি সহজ প্রশ্ন করুন।',
    ],
    interview: [
      'ভালো শুরু করেছেন। ওই পরিস্থিতিতে সবচেয়ে বড় বাধা কী ছিল এবং আপনি নিজে কী পদক্ষেপ নিয়েছিলেন?',
      'পরিষ্কার বলেছেন। এর ফলে কী পরিবর্তন এসেছিল—কোনো সুনির্দিষ্ট ফলাফল বলতে পারবেন?',
    ],
    public_speaking: [
      'দারুণ উপস্থাপনা! শ্রোতাদের মনে গেঁথে যাওয়ার মতো একটি ছোট উদাহরণ বা গল্প যোগ করুন তো।',
      'খুবই স্পষ্ট। এবার একটি শক্তিশালী শেষ বাক্য দিয়ে আপনার বক্তব্য শেষ করুন।',
    ],
    social: [
      'আপনার বলার ভঙ্গি খুব আন্তরিক। এবার অন্যজনের মতামত জানতে কীভাবে প্রশ্ন করবেন?',
      'সুন্দর দৃষ্টিভঙ্গি! কেউ দ্বিমত পোষণ করলে ভদ্রভাবে কীভাবে নিজের যুক্তি তুলে ধরবেন?',
    ],
  },
  'zh-CN': {
    daily: [
      '表达得很自然！在这个过程中，哪个细节让你印象最深？',
      '节奏不错。接下来你会用什么问题把话题顺畅地抛给对方呢？',
    ],
    interview: [
      '开场很清晰。能具体说说当时最难的挑战是什么，以及你个人做出了哪项关键决定吗？',
      '不错。最后取得了怎样可衡量的成果？如果重来一次，你会怎么优化？',
    ],
    public_speaking: [
      '很有感染力！现在试着加一个具体的例子或数据，让听众立刻记住你的观点。',
      '逻辑很清楚。请用一句有力的金句作为这段发言的收尾吧。',
    ],
    social: [
      '非常得体！接下来你会怎么顺势提问，让对方也乐于分享？',
      '很有见地。如果有人持不同意见，你会如何礼貌又坚定地回应？',
    ],
  },
};

const NON_TOPIC_WORDS = new Set([
  'hello', 'there', 'today', 'thanks', 'thank', 'please', 'great', 'excited', 'practice',
  'practicing', 'really', 'actually', 'basically', 'maybe', 'think', 'thought', 'going',
  'would', 'could', 'should', 'about', 'because', 'which', 'where', 'there', 'their',
  'something', 'someone', 'everyone', 'things', 'stuff', 'doing', 'being', 'happy', 'ready',
]);

function extractMeaningfulKeyword(text: string, language: LanguageCode): string | null {
  if (language !== 'en-US') {
    return null;
  }
  const words = text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, '')
    .split(/\s+/)
    .filter((w) => w.length >= 5 && !NON_TOPIC_WORDS.has(w));
  return words[0] ?? null;
}

function detectUserIntent(text: string): UserIntent {
  const clean = text.trim();
  const lower = clean.toLowerCase();
  const wordCount = clean.split(/\s+/).filter(Boolean).length;

  const isGreetingPattern =
    /^(hi|hello|hey|good morning|good afternoon|good evening|hola|buenos|bonjour|salut|hallo|guten|namaste|नमस्ते|নমস্কার|こんにちは|你好)\b/i.test(
      lower,
    );

  if (
    isGreetingPattern &&
    (wordCount <= 10 || /how are you|excited to practice|nice to meet|glad to be/i.test(lower))
  ) {
    return 'greeting';
  }

  if (
    /\b(help me|give me an example|i don't know|i do not know|don't know what to say|stuck|hint|not sure what|what should i say|can you repeat)\b/i.test(
      lower,
    )
  ) {
    return 'help_request';
  }

  if (
    clean.endsWith('?') ||
    /^(what|how|why|when|where|who|which|can you|could you|do you|would you|is there)\b/i.test(
      lower,
    )
  ) {
    return 'question';
  }

  if (wordCount <= 4) {
    return 'short_reply';
  }

  return 'substantive_turn';
}

function buildIntentReply(params: {
  intent: UserIntent;
  userText: string;
  characterId: string;
  language: LanguageCode;
  level: ProficiencyLevel;
  topic: TopicCategory;
  scenarioId: string;
  customPrompt?: string;
  turnIndex: number;
}): string | null {
  const { intent, userText, characterId, language, topic, scenarioId, customPrompt, turnIndex } = params;
  const char = CHARACTER_MAP[characterId];
  const scenario = SCENARIO_MAP[scenarioId];
  const lower = userText.toLowerCase();
  const langStarter = LANGUAGE_MAP[language].starterHints[topic][0];

  if (language !== 'en-US') {
    if (intent === 'greeting') {
      const greetingReplies: Partial<Record<LanguageCode, string>> = {
        'es-ES': `¡Hola! Me alegra mucho practicar contigo hoy. Empecemos con la escena (${scenario?.title ?? topic}): ¿cómo iniciarías tu respuesta?`,
        'fr-FR': `Bonjour ! Ravi(e) de pratiquer avec vous aujourd'hui. Lançons-nous dans la mise en situation : que diriez-vous en premier ?`,
        'de-DE': `Hallo! Schön, dass wir heute zusammen üben. Starten wir direkt in die Situation—wie beginnen Sie?`,
        'ja-JP': `こんにちは！今日も楽しく練習しましょう。さっそく今回のテーマで最初のひとことを話してみてください。`,
        'hi-IN': `नमस्ते! आज साथ में अभ्यास करके बहुत खुशी हुई। चलिए सीधे विषय से शुरुआत करते हैं—आप अपना पहला वाक्य कैसे कहेंगे?`,
        'bn-IN': `নমস্কার! আজ একসাথে অনুশীলন করতে পেরে খুব ভালো লাগছে। চলুন সরাসরি আমাদের বিষয়ে ঢুকি—আপনি কীভাবে শুরু করবেন?`,
        'zh-CN': `你好！很高兴今天陪你一起练习。我们直接进入场景吧——你会怎样说出第一句话？`,
      };
      return greetingReplies[language] ?? null;
    }
    if (intent === 'help_request' && langStarter) {
      return `${langStarter}`;
    }
    return null;
  }

  const firstName = char?.name.split(' ')[0] ?? 'Coach';

  if (intent === 'greeting') {
    const howAreYouAck = /how are you|how's your|hows your/i.test(lower)
      ? `I am doing great, thanks for asking! `
      : `Welcome—it is great to have you here! `;

    if (customPrompt?.trim()) {
      return `${howAreYouAck}Whenever you are ready, jump right into your custom scenario ("${customPrompt.trim()}") with your opening sentence.`;
    }

    const introByScenario: Record<string, string> = {
      'daily-cafe-catchup': `Imagine we just sat down with warm drinks—how has your week been treating you?`,
      'daily-travel-resolve': `Let us role-play the ticket counter: tell me what happened with your train or flight so we can resolve it together.`,
      'interview-behavioral-star': `Let us jump into the interview chair—walk me through a challenging project you led and what outcome you achieved.`,
      'interview-role-pitch': `Give me your 30-second "Tell me about yourself" pitch whenever you are ready.`,
      'public-keynote-hook': `Picture the audience leaning in—deliver your opening hook in two strong sentences.`,
      'public-tough-qa': `I will act as an audience member in Q&A: give me the one-sentence claim from your talk you are ready to defend.`,
      'social-networking-mixer': `Imagine we just met near the coffee table at a conference—break the ice naturally!`,
      'social-tactful-disagree': `Suppose a teammate suggests rushing a launch without testing—how would you raise your concern tactfully?`,
    };

    return `${howAreYouAck}${introByScenario[scenarioId] ?? 'Go ahead with your first thought whenever you feel ready.'}`;
  }

  if (intent === 'help_request') {
    const hintLine = langStarter ? `For example, you could try: "${langStarter}"` : '';
    return `No problem at all—take a breath and start simple. ${hintLine} Want to try saying your own version of that?`;
  }

  if (intent === 'question') {
    if (/what.*(name|your role|do you do)/i.test(lower)) {
      return `I am ${char?.name ?? firstName}, your ${char?.role ?? 'communication coach'}. Today we are practicing ${scenario?.title ?? topic}. Go ahead and try your next line—I will respond naturally and give you live feedback.`;
    }
    if (scenarioId === 'daily-cafe-catchup') {
      return `Great question! Today I would recommend our toasted oat latte with a warm almond croissant—not overly sweet. Would you like to customize anything or ask about ingredients?`;
    }
    if (scenarioId === 'daily-travel-resolve') {
      return `Certainly—the next express train leaves at 10:25 from Platform 4, and your ticket qualifies for a free transfer. Does that timing work for your connection, or should we check a later option?`;
    }
    if (topic === 'interview') {
      return `Good question to ask in an interview! Our team values crisp ownership, transparent trade-offs, and fast iteration with users. How does that align with the way you like to work?`;
    }
    if (topic === 'public_speaking') {
      return `Audience members usually ask that because they want real-world proof. Try answering with one concrete example or metric in two short sentences.`;
    }
    return `Good question! In a real social setting, keeping curiosity balanced works wonders—share your own view in one sentence first, then invite my perspective.`;
  }

  if (intent === 'short_reply') {
    return `Good start! To build stronger fluency, try expanding that into two complete sentences—share *why* or add one concrete detail.`;
  }

  // Substantive turn: tailor to scenario progression + coach voice + keyword reflection
  const stageList = SCENARIO_STAGE_LINES[scenarioId] ?? FOLLOW_UP_BANK['en-US'][topic];
  const stageLine = stageList[turnIndex % stageList.length];
  const keyword = extractMeaningfulKeyword(userText, language);

  let opener = '';
  if (keyword) {
    if (char?.id === 'marcus') {
      opener = `I like the energy around "${keyword}"—it gives your point real weight. `;
    } else if (char?.id === 'sofia') {
      opener = `That point about "${keyword}" feels very natural and relatable. `;
    } else if (char?.id === 'kenji') {
      opener = `Bringing up "${keyword}" adds helpful clarity. `;
    } else {
      opener = `Anchoring on "${keyword}" works effectively here. `;
    }
  } else if (char?.id === 'marcus') {
    opener = `Strong delivery! `;
  } else if (char?.id === 'sofia') {
    opener = `I love how genuine that sounds. `;
  } else if (char?.id === 'kenji') {
    opener = `Thoughtful and measured. `;
  } else {
    opener = `Clear framing. `;
  }

  if (customPrompt?.trim() && turnIndex === 0) {
    return `${opener}Keeping "${customPrompt.trim()}" in mind, what specific challenge or turning point happened next?`;
  }

  return `${opener}${stageLine}`;
}

export function generateBuiltInReply(params: {
  characterId: string;
  language: LanguageCode;
  level: ProficiencyLevel;
  topic: TopicCategory;
  scenarioId: string;
  customPrompt?: string;
  history: ConversationMessage[];
  userText: string;
}): CoachReplyResult {
  const { characterId, language, level, topic, scenarioId, customPrompt, history, userText } = params;
  const userMsg: ConversationMessage = {
    id: 'temp-check',
    sender: 'user',
    text: userText,
    timestamp: new Date().toISOString(),
    language,
  };

  const detectedErrors = analyzeMessageErrors(userMsg, language, topic);
  const userTurnIndex = Math.max(0, history.filter((m) => m.sender === 'user').length - 1);
  const intent = detectUserIntent(userText);

  let expression: CharacterExpression = 'encouraging';
  let coachingNote: string | undefined;

  if (detectedErrors.some((e) => e.category === 'hesitation')) {
    expression = 'encouraging';
    coachingNote = 'Tip: Pause silently instead of using filler words.';
  } else if (detectedErrors.some((e) => e.category === 'grammar' || e.category === 'word_usage')) {
    expression = 'curious';
    const firstErr = detectedErrors[0];
    coachingNote = `Quick polish: "${firstErr.flaggedSegment}" → "${firstErr.suggestedCorrection}"`;
  } else if (intent === 'question' || intent === 'help_request') {
    expression = 'curious';
    coachingNote =
      intent === 'question'
        ? 'Great interactive habit—asking natural questions builds rapport!'
        : 'Take your time—try the sample phrase above in your own words.';
  } else if (userText.trim().split(/\s+/).length >= 14) {
    expression = 'impressed';
    coachingNote = 'Great sentence depth and clarity!';
  } else if (userTurnIndex >= 2) {
    expression = 'emphatic';
  }

  const intentReply = buildIntentReply({
    intent,
    userText,
    characterId,
    language,
    level,
    topic,
    scenarioId,
    customPrompt,
    turnIndex: userTurnIndex,
  });

  if (intentReply) {
    return {
      replyText: intentReply,
      expression,
      coachingNote,
      engineUsed: 'built-in',
    };
  }

  const bank = FOLLOW_UP_BANK[language]?.[topic] ?? FOLLOW_UP_BANK['en-US'][topic];
  const baseFollowUp = bank[userTurnIndex % bank.length];

  return {
    replyText: baseFollowUp,
    expression,
    coachingNote,
    engineUsed: 'built-in',
  };
}

export async function generateCoachReply(params: {
  characterId: string;
  language: LanguageCode;
  level: ProficiencyLevel;
  topic: TopicCategory;
  scenarioId: string;
  customPrompt?: string;
  history: ConversationMessage[];
  userText: string;
  geminiApiKey?: string;
  previousInteractionId?: string;
}): Promise<CoachReplyResult> {
  const {
    characterId,
    language,
    level,
    topic,
    scenarioId,
    customPrompt,
    history,
    userText,
    geminiApiKey,
    previousInteractionId,
  } = params;

  const trimmedKey = geminiApiKey?.trim();
  if (trimmedKey) {
    try {
      const { GoogleGenAI } = await import('@google/genai');
      const character = CHARACTER_MAP[characterId];
      const langCfg = LANGUAGE_MAP[language];
      const scenario = SCENARIO_MAP[scenarioId];
      const ai = new GoogleGenAI({ apiKey: trimmedKey });

      const systemInstruction = [
        `You are ${character.name}, ${character.role}. Style: ${character.speakingStyle}.`,
        `Practice Language: ${langCfg.name} (${langCfg.nativeName}, code ${langCfg.code}). Reply ONLY in ${langCfg.name}.`,
        `Learner Proficiency: ${level}. Topic: ${scenario?.title ?? topic}.`,
        customPrompt ? `Custom scenario context: ${customPrompt}` : '',
        `Respond naturally to what the user just said in 2-3 conversational sentences, answer any question they asked, ask one relevant follow-up question, and include a concise coaching_note in English if helpful.`,
      ]
        .filter(Boolean)
        .join('\n');

      const response = await ai.interactions.create({
        model: 'gemini-4-hydrogen',
        system_instruction: systemInstruction,
        input: userText,
        previous_interaction_id: previousInteractionId,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              reply: { type: 'string' },
              expression: {
                type: 'string',
                enum: ['neutral', 'encouraging', 'impressed', 'curious', 'emphatic'],
              },
              coaching_note: { type: 'string' },
            },
            required: ['reply', 'expression'],
          },
        },
      });

      const raw = response.output_text ?? '';
      const parsed = JSON.parse(raw) as {
        reply?: string;
        expression?: CharacterExpression;
        coaching_note?: string;
      };

      if (parsed.reply) {
        return {
          replyText: parsed.reply,
          expression: parsed.expression ?? 'encouraging',
          coachingNote: parsed.coaching_note || undefined,
          engineUsed: 'gemini-4-hydrogen',
          interactionId: response.id,
        };
      }
    } catch {
      // Fallback cleanly to built-in conversation engine
    }
  }

  return generateBuiltInReply({
    characterId,
    language,
    level,
    topic,
    scenarioId,
    customPrompt,
    history,
    userText,
  });
}

export async function generateFullAssessment(params: {
  messages: ConversationMessage[];
  language: LanguageCode;
  level: ProficiencyLevel;
  topic: TopicCategory;
  geminiApiKey?: string;
}): Promise<{ report: AssessmentReport; engineUsed: 'built-in' | 'gemini-4-hydrogen' }> {
  const baseline = assessConversation(params);
  const trimmedKey = params.geminiApiKey?.trim();
  const userMessages = params.messages.filter((m) => m.sender === 'user');

  if (!trimmedKey || userMessages.length === 0) {
    return { report: baseline, engineUsed: 'built-in' };
  }

  try {
    const { GoogleGenAI } = await import('@google/genai');
    const ai = new GoogleGenAI({ apiKey: trimmedKey });
    const transcript = params.messages
      .map((m) => `${m.sender === 'user' ? 'LEARNER' : 'COACH'}: ${m.text}`)
      .join('\n');

    const response = await ai.interactions.create({
      model: 'gemini-4-hydrogen',
      system_instruction: `You are an expert multilingual communication evaluator. Evaluate the LEARNER turns in ${LANGUAGE_MAP[params.language].name} for topic "${params.topic}" at "${params.level}" proficiency. Return realistic scores (0-100), concise summary, top 2 strengths, top 2 weaknesses, and up to 3 improved sentence rewrites.`,
      input: transcript,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            summary: { type: 'string' },
            dimensions: {
              type: 'object',
              properties: {
                fluency: { type: 'number' },
                confidence: { type: 'number' },
                grammar: { type: 'number' },
                vocabulary: { type: 'number' },
                pronunciation: { type: 'number' },
                clarity: { type: 'number' },
              },
              required: ['fluency', 'confidence', 'grammar', 'vocabulary', 'pronunciation', 'clarity'],
            },
            strengths: { type: 'array', items: { type: 'string' } },
            weaknesses: { type: 'array', items: { type: 'string' } },
            suggestions: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  original: { type: 'string' },
                  corrected: { type: 'string' },
                  elevated: { type: 'string' },
                  rationale: { type: 'string' },
                },
                required: ['original', 'corrected', 'elevated', 'rationale'],
              },
            },
          },
          required: ['summary', 'dimensions', 'strengths', 'weaknesses'],
        },
      },
    });

    const parsed = JSON.parse(response.output_text ?? '{}') as {
      summary?: string;
      dimensions?: Partial<AssessmentReport['dimensions']>;
      strengths?: string[];
      weaknesses?: string[];
      suggestions?: Array<{
        original: string;
        corrected: string;
        elevated: string;
        rationale: string;
      }>;
    };

    const dims = {
      fluency: Math.round(parsed.dimensions?.fluency ?? baseline.dimensions.fluency),
      confidence: Math.round(parsed.dimensions?.confidence ?? baseline.dimensions.confidence),
      grammar: Math.round(parsed.dimensions?.grammar ?? baseline.dimensions.grammar),
      vocabulary: Math.round(parsed.dimensions?.vocabulary ?? baseline.dimensions.vocabulary),
      pronunciation: Math.round(parsed.dimensions?.pronunciation ?? baseline.dimensions.pronunciation),
      clarity: Math.round(parsed.dimensions?.clarity ?? baseline.dimensions.clarity),
    };
    const overallScore = Math.round(
      (dims.fluency + dims.confidence + dims.grammar + dims.vocabulary + dims.pronunciation + dims.clarity) / 6,
    );

    return {
      engineUsed: 'gemini-4-hydrogen',
      report: {
        ...baseline,
        overallScore,
        summary: parsed.summary || baseline.summary,
        dimensions: dims,
        strengths: parsed.strengths?.length ? parsed.strengths.slice(0, 3) : baseline.strengths,
        weaknesses: parsed.weaknesses?.length ? parsed.weaknesses.slice(0, 3) : baseline.weaknesses,
        sentenceSuggestions: parsed.suggestions?.length
          ? parsed.suggestions.map((s, idx) => ({ id: `gemini-sug-${idx}`, ...s }))
          : baseline.sentenceSuggestions,
      },
    };
  } catch {
    return { report: baseline, engineUsed: 'built-in' };
  }
}
