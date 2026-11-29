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

const FOLLOW_UP_BANK: Record<
  LanguageCode,
  Record<TopicCategory, string[]>
> = {
  'en-US': {
    daily: [
      'That sounds genuinely refreshing. What part of that experience stood out the most to you, and how would you describe it to a friend?',
      'I love how natural that sounded! If you had to ask a follow-up question in that situation, what would you ask next?',
      'Nice pacing! Try expanding on one small sensory or practical detail so your story feels even more vivid.',
    ],
    interview: [
      'Strong start. Let us dig deeper: what was the single toughest obstacle in that scenario, and what specific decision did *you* personally make?',
      'Good framing. How did you measure the outcome afterward—could you quantify the impact or share what your manager noticed?',
      'Let me play a slightly skeptical interviewer: looking back, what would you handle differently if that exact situation happened next quarter?',
    ],
    public_speaking: [
      'Great energy! Now imagine half the room is checking their phones—deliver one concrete statistic or vivid 1-sentence story to lock their attention back in.',
      'Clear core message. Suppose an audience member asks, "Why does this matter right now?"—how do you answer in two crisp sentences?',
      'Strong conviction. Let us practice the close: wrap up your point with a memorable call to action.',
    ],
    social: [
      'That is a very approachable way to put it. How would you smoothly keep the dialogue flowing by turning the spotlight back onto the other person?',
      'Thoughtful point! Now imagine the other person politely disagrees with you—how would you validate their view while standing by yours?',
      'Nice warmth. Wrap up this thread naturally as if you are about to exchange contact info or move on gracefully.',
    ],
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

function extractMeaningfulKeyword(text: string, language: LanguageCode): string | null {
  if (language === 'ja-JP' || language === 'zh-CN' || language === 'hi-IN' || language === 'bn-IN') {
    return null;
  }
  const stopWords = new Set([
    'that', 'this', 'with', 'from', 'have', 'there', 'their', 'about', 'would', 'could',
    'should', 'really', 'actually', 'basically', 'maybe', 'think', 'because', 'which',
    'when', 'what', 'where', 'para', 'como', 'pero', 'avec', 'pour', 'dans', 'auch', 'oder',
  ]);
  const words = text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, '')
    .split(/\s+/)
    .filter((w) => w.length >= 5 && !stopWords.has(w));
  return words[0] ?? null;
}

export function generateBuiltInReply(params: {
  characterId: string;
  language: LanguageCode;
  level: ProficiencyLevel;
  topic: TopicCategory;
  scenarioId: string;
  history: ConversationMessage[];
  userText: string;
}): CoachReplyResult {
  const { characterId, language, level, topic, history, userText } = params;
  const character = CHARACTER_MAP[characterId];
  const userMsg: ConversationMessage = {
    id: 'temp-check',
    sender: 'user',
    text: userText,
    timestamp: new Date().toISOString(),
    language,
  };

  const detectedErrors = analyzeMessageErrors(userMsg, language, topic);
  const turnIndex = history.filter((m) => m.sender === 'user').length;
  const bank = FOLLOW_UP_BANK[language]?.[topic] ?? FOLLOW_UP_BANK['en-US'][topic];
  const baseFollowUp = bank[turnIndex % bank.length];

  let expression: CharacterExpression = 'encouraging';
  let coachingNote: string | undefined;

  if (detectedErrors.some((e) => e.category === 'hesitation')) {
    expression = 'encouraging';
    coachingNote = 'Tip: Pause silently instead of using filler words.';
  } else if (detectedErrors.some((e) => e.category === 'grammar' || e.category === 'word_usage')) {
    expression = 'curious';
    const firstErr = detectedErrors[0];
    coachingNote = `Quick polish: "${firstErr.flaggedSegment}" → "${firstErr.suggestedCorrection}"`;
  } else if (userText.trim().split(/\s+/).length >= 16) {
    expression = 'impressed';
    coachingNote = 'Great sentence depth and clarity!';
  } else if (turnIndex >= 2) {
    expression = 'emphatic';
  }

  let ackPrefix = '';
  const keyword = extractMeaningfulKeyword(userText, language);
  if (language === 'en-US') {
    if (keyword) {
      ackPrefix =
        level === 'beginner'
          ? `Good job mentioning "${keyword}"! `
          : `Highlighting "${keyword}" works well here. `;
    } else if (character?.id === 'marcus') {
      ackPrefix = 'I hear the intention there! ';
    } else if (character?.id === 'elena') {
      ackPrefix = 'Thank you for sharing that context. ';
    }
  }

  return {
    replyText: `${ackPrefix}${baseFollowUp}`,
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
        `Respond naturally in 2-3 conversational sentences, ask one relevant follow-up question, and include a concise coaching_note in English if helpful.`,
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
