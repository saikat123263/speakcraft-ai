import { LanguageCode, LanguageConfig } from '../types/communication';

export const LANGUAGES: LanguageConfig[] = [
  {
    code: 'en-US',
    name: 'English',
    nativeName: 'English',
    shortCode: 'EN',
    regionLabel: 'US / Global',
    fillerWords: ['um', 'uh', 'er', 'ah', 'like', 'you know', 'basically', 'actually', 'literally', 'sort of', 'kind of', 'i mean', 'so yeah'],
    sampleGreetings: {
      beginner: 'Hello! I am excited to practice speaking clearly today.',
      intermediate: 'Hi there! I would like to sharpen how I structure my thoughts under pressure.',
      advanced: 'Good morning. Today I want to refine my executive cadence and precision of phrasing.',
    },
    starterHints: {
      daily: [
        'Hi, could you recommend something warm for a rainy morning, maybe not too sweet?',
        'Excuse me, my train was delayed and I am trying to rebook my connection cleanly.',
        'Hey! How was your weekend? I finally visited that new neighborhood bookstore.',
      ],
      interview: [
        'In my previous role, I led a cross-functional redesign that reduced onboarding drop-offs by 28%.',
        'When I faced an unexpected deadline shift, I broke the deliverables into two-day milestones.',
        'I am particularly drawn to this team because of how closely engineering collaborates with research.',
      ],
      public_speaking: [
        'Imagine walking into a room where nobody understands your product—until you tell one three-sentence story.',
        'Today I want to challenge one assumption we all make about everyday communication.',
        'Thank you for that question. The short answer is speed, and the deeper reason is trust.',
      ],
      social: [
        'That is a fascinating point—what led your team to choose that direction in the first place?',
        'I completely see where you are coming from, though in practice I noticed a slight trade-off.',
        'Nice to meet you! What brought you to today’s summit?',
      ],
    },
    culturalTip: 'Aim for crisp active verbs, short breathing pauses instead of filler words, and signposting ("First…", "The key reason is…").',
  },
  {
    code: 'es-ES',
    name: 'Spanish',
    nativeName: 'Español',
    shortCode: 'ES',
    regionLabel: 'España / LatAm',
    fillerWords: ['eh', 'este', 'pues', 'o sea', 'bueno', 'como que', 'entonces', 'vale', 'a ver'],
    sampleGreetings: {
      beginner: '¡Hola! Estoy practicando español para hablar con más confianza.',
      intermediate: '¡Buenas! Me gustaría mejorar mi fluidez en conversaciones cotidianas y entrevistas.',
      advanced: 'Hola, hoy quiero perfeccionar mis conectores discursivos y la precisión del subjuntivo.',
    },
    starterHints: {
      daily: [
        'Hola, ¿me podría recomendar un plato típico que no sea muy picante, por favor?',
        'Disculpa, ¿sabes a qué hora sale el próximo tren hacia el centro?',
      ],
      interview: [
        'En mi último proyecto, coordiné a cuatro personas para entregar la plataforma antes de la fecha límite.',
        'Mi mayor fortaleza es mantener la calma y comunicar prioridades claras cuando cambia el alcance.',
      ],
      public_speaking: [
        'Hoy quiero compartir una idea sencilla que transformó la manera en que colabora nuestro equipo.',
        'Gracias por su pregunta; permítame responder con un ejemplo concreto.',
      ],
      social: [
        '¡Mucho gusto! ¿Qué te ha parecido la charla de esta mañana?',
        'Entiendo tu punto de vista, aunque también creo que vale la pena considerar el contexto local.',
      ],
    },
    culturalTip: 'Use natural discourse markers like "la verdad es que", "por un lado", and match formal "usted" vs. casual "tú".',
  },
  {
    code: 'fr-FR',
    name: 'French',
    nativeName: 'Français',
    shortCode: 'FR',
    regionLabel: 'France / Francophonie',
    fillerWords: ['euh', 'ben', 'du coup', 'en fait', 'genre', 'voilà', 'bah', 'tu vois'],
    sampleGreetings: {
      beginner: 'Bonjour ! Je veux pratiquer mon français à l’oral.',
      intermediate: 'Bonjour, je souhaite parler avec plus de naturel et moins d’hésitation.',
      advanced: 'Bonjour ! Aujourd’hui, je veux travailler la nuance et la fluidité de mon argumentation.',
    },
    starterHints: {
      daily: [
        'Bonjour, je voudrais un café allongé et un croissant aux amandes, s’il vous plaît.',
        'Excusez-moi, est-ce que cette rue mène directement à la gare ?',
      ],
      interview: [
        'Au cours de mon expérience précédente, j’ai restructuré le suivi client pour réduire les délais de réponse.',
        'Ce poste m’attire particulièrement pour son équilibre entre stratégie et exécution technique.',
      ],
      public_speaking: [
        'Imaginez une journée où chaque réunion dure quinze minutes et se termine par une décision claire.',
        'Merci pour cette question très pertinente. Voici comment nous l’avons abordée.',
      ],
      social: [
        'Ravi de vous rencontrer ! Qu’est-ce qui vous a amené à cet événement ?',
        'Je comprends tout à fait votre point de vue, néanmoins j’ai observé un autre aspect.',
      ],
    },
    culturalTip: 'Open interactions politely with "Bonjour / Excusez-moi", and avoid leaning too heavily on "du coup" or "euh".',
  },
  {
    code: 'de-DE',
    name: 'German',
    nativeName: 'Deutsch',
    shortCode: 'DE',
    regionLabel: 'DACH',
    fillerWords: ['äh', 'ähm', 'halt', 'irgendwie', 'also', 'sozusagen', 'eigentlich', 'quasi'],
    sampleGreetings: {
      beginner: 'Hallo! Ich möchte heute mein Deutsch im Gespräch üben.',
      intermediate: 'Guten Tag! Ich möchte flüssiger sprechen und sicherer Sätze bilden.',
      advanced: 'Guten Tag! Heute möchte ich präzise Formulierungen und souveräne Übergänge trainieren.',
    },
    starterHints: {
      daily: [
        'Guten Morgen, ich hätte gern einen Filterkaffee und ein belegtes Brötchen zum Mitnehmen.',
        'Entschuldigung, können Sie mir sagen, ob dieser Zug am Hauptbahnhof hält?',
      ],
      interview: [
        'In meiner letzten Position habe ich ein Team von fünf Entwicklern durch eine Produktumstellung geleitet.',
        'Unter Zeitdruck hilft mir eine klare Prioritätenliste, damit alle Beteiligten informiert bleiben.',
      ],
      public_speaking: [
        'Stellen Sie sich vor, wir könnten jede komplexe Entscheidung in drei klaren Schritten erklären.',
        'Vielen Dank für Ihre Frage. Lassen Sie mich das kurz an einem Beispiel erläutern.',
      ],
      social: [
        'Freut mich sehr! Wie hat Ihnen der erste Vortrag heute gefallen?',
        'Da stimme ich Ihnen teilweise zu, allerdings sehe ich bei den Kosten noch ein Risiko.',
      ],
    },
    culturalTip: 'Keep verb-second word order crisp in main clauses and put conjugated verbs cleanly at the end of subordinate clauses.',
  },
  {
    code: 'ja-JP',
    name: 'Japanese',
    nativeName: '日本語',
    shortCode: 'JA',
    regionLabel: '日本',
    fillerWords: ['えっと', 'あの', 'なんか', 'まあ', 'その', 'というか', 'えー'],
    sampleGreetings: {
      beginner: 'こんにちは！今日、日本語の会話を練習したいです。',
      intermediate: 'こんにちは。自然な敬語とスムーズな返答を練習したいです。',
      advanced: '本日は、説得力のある構成と場面に応じた丁寧な表現を磨きたいと思います。',
    },
    starterHints: {
      daily: [
        'すみません、温かい抹茶ラテを一つお願いできますか。',
        '申し訳ありませんが、新宿駅への乗り換え案内を教えていただけますか。',
      ],
      interview: [
        '前職では、顧客の課題を整理し、開発チームとの連携を改善して納期を短縮しました。',
        '私の強みは、状況を冷静に分析し、周囲と協力しながら解決策を実行できる点です。',
      ],
      public_speaking: [
        '本日は、日々のコミュニケーションを少し変えるだけで成果が大きく変わる理由をお話しします。',
        'ご質問ありがとうございます。結論から申し上げますと、鍵は事前準備にあります。',
      ],
      social: [
        'はじめまして！本日のイベントにはどのようなきっかけで参加されましたか。',
        'おっしゃる通りだと思います。一方で、現場の負担も考慮する必要がありますね。',
      ],
    },
    culturalTip: 'Match politeness register (です/ます vs. 敬語 in interviews) and use active-listening backchannels naturally.',
  },
  {
    code: 'hi-IN',
    name: 'Hindi',
    nativeName: 'हिन्दी',
    shortCode: 'HI',
    regionLabel: 'भारत',
    fillerWords: ['मतलब', 'अम्म', 'तो', 'जैसे', 'वो क्या है', 'बेसिकली', 'हाँ तो'],
    sampleGreetings: {
      beginner: 'नमस्ते! मैं आज हिंदी में आत्मविश्वास से बोलने का अभ्यास करना चाहता हूँ।',
      intermediate: 'नमस्ते! मैं अपनी बातचीत को ज़्यादा स्पष्ट और प्रभावशाली बनाना चाहता हूँ।',
      advanced: 'नमस्कार, आज मैं औपचारिक प्रस्तुति और सटीक शब्दावली का अभ्यास करना चाहूँगा।',
    },
    starterHints: {
      daily: [
        'नमस्ते, क्या मुझे एक कप अदरक वाली चाय और थोड़ा कम मीठा नाश्ता मिल सकता है?',
        'माफ़ कीजिए, क्या आप बता सकते हैं कि मेट्रो स्टेशन यहाँ से कितनी दूर है?',
      ],
      interview: [
        'मेरी पिछली भूमिका में मैंने एक नई प्रक्रिया शुरू की जिससे टीम की गति बीस प्रतिशत बढ़ गई।',
        'चुनौतीपूर्ण परिस्थितियों में मैं पहले समस्या की जड़ समझता हूँ और फिर स्पष्ट योजना बनाता हूँ।',
      ],
      public_speaking: [
        'सोचिए, अगर आपकी बात के पहले तीस सेकंड ही श्रोताओं का पूरा ध्यान खींच लें तो कैसा होगा?',
        'आपका प्रश्न बहुत अच्छा है। इसका सीधा उत्तर स्पष्टता और अभ्यास में छिपा है।',
      ],
      social: [
        'आपसे मिलकर बहुत अच्छा लगा! आज के कार्यक्रम में आपकी क्या रुचि है?',
        'मैं आपकी बात से सहमत हूँ, लेकिन एक दूसरे पहलू पर भी ध्यान देना ज़रूरी है।',
      ],
    },
    culturalTip: 'Balance respectful "आप" forms in interviews and public speaking with natural pauses rather than repetitive fillers.',
  },
  {
    code: 'bn-IN',
    name: 'Bengali',
    nativeName: 'বাংলা',
    shortCode: 'BN',
    regionLabel: 'বাংলা / India & BD',
    fillerWords: ['মানে', 'ইয়ে', 'আসলে', 'উম', 'তো', 'ধরো', 'একচুয়ালি'],
    sampleGreetings: {
      beginner: 'নমস্কার! আমি আজ বাংলায় স্পষ্টভাবে কথা বলার অনুশীলন করতে চাই।',
      intermediate: 'নমস্কার! আমি দৈনন্দিন ও পেশাদার কথোপকথনে আরও সাবলীল হতে চাই।',
      advanced: 'নমস্কার, আজ আমি যুক্তিপূর্ণ উপস্থাপনা ও সমৃদ্ধ শব্দচয়ন নিয়ে অনুশীলন করতে চাই।',
    },
    starterHints: {
      daily: [
        'নমস্কার, দয়া করে এক কাপ হালকা চিনির চা আর গরম সিঙাড়া দেবেন?',
        'দাদা, একটু বলবেন কি এখান থেকে মেট্রো স্টেশনে যাওয়ার সহজ রাস্তা কোনটা?',
      ],
      interview: [
        'আমার আগের কাজে আমি একটি ছোট দলকে নেতৃত্ব দিয়ে নির্ধারিত সময়ের আগেই প্রজেক্ট শেষ করেছিলাম।',
        'চাপের মুখেও আমি ধাপে ধাপে সমস্যার সমাধান করতে ও সবার সাথে পরিষ্কার যোগাযোগ রাখতে পছন্দ করি।',
      ],
      public_speaking: [
        'ভাবুন তো, মাত্র তিন মিনিটে কীভাবে আপনি জটিল একটি বিষয় সবার কাছে সহজ করে তুলে ধরতে পারেন।',
        'খুব সুন্দর প্রশ্ন করেছেন। সংক্ষেপে বললে, আসল শক্তি হলো স্পষ্ট চিন্তা ও প্রস্তুতি।',
      ],
      social: [
        'আপনার সাথে পরিচিত হয়ে খুব ভালো লাগল! আজকের অনুষ্ঠানে আপনার কোন অংশটি সবচেয়ে ভালো লেগেছে?',
        'আপনার কথাটা একদম ঠিক, তবে বাস্তবে প্রয়োগের সময় আরেকটু সহজ করা যায় কি না দেখা দরকার।',
      ],
    },
    culturalTip: 'Keep verb endings consistent between "আপনি" (formal) and "তুমি" (friendly), and minimize "মানে / ইয়ে" fillers.',
  },
  {
    code: 'zh-CN',
    name: 'Mandarin Chinese',
    nativeName: '中文',
    shortCode: 'ZH',
    regionLabel: '普通话',
    fillerWords: ['嗯', '那个', '就是', '然后', '怎么说呢', '其实', '呃'],
    sampleGreetings: {
      beginner: '你好！今天我想练习更自然地用中文交流。',
      intermediate: '你好，我希望提高表达的流畅度和逻辑性。',
      advanced: '你好！今天我想重点打磨即兴演讲与商务沟通中的精准用词。',
    },
    starterHints: {
      daily: [
        '你好，麻烦帮我点一杯少糖的热拿铁，外带谢谢。',
        '请问一下，去地铁站的话是不是从前面那个路口右转？',
      ],
      interview: [
        '在上一份工作中，我主导优化了客户反馈流程，使团队处理效率提升了百分之三十。',
        '面对突发需求变更时，我会先对齐核心目标，再重新分配时间节点。',
      ],
      public_speaking: [
        '想象一下，如果你只需三十秒，就能让听众记住你的核心观点，这会带来什么改变？',
        '谢谢你的提问。简单来说，关键在于把复杂信息拆解成三个清晰的步骤。',
      ],
      social: [
        '很高兴认识你！你今天主要是来交流哪方面的话题？',
        '我理解你的看法，不过从用户体验的角度来看，我们还可以再进一步优化。',
      ],
    },
    culturalTip: 'Structure points with clear markers like "首先… 其次… 最后…" and avoid repeating "那个 / 就是" between clauses.',
  },
];

export const LANGUAGE_MAP: Record<LanguageCode, LanguageConfig> = Object.fromEntries(
  LANGUAGES.map((lang) => [lang.code, lang]),
) as Record<LanguageCode, LanguageConfig>;
