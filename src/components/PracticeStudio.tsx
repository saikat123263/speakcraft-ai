import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Globe2,
  Lightbulb,
  Mic,
  MicOff,
  RotateCcw,
  Send,
  Sparkles,
  Volume2,
  SlidersHorizontal,
  Clock,
} from 'lucide-react';
import { AI_CHARACTERS, CHARACTER_MAP } from '../data/characters';
import { LANGUAGES, LANGUAGE_MAP } from '../data/languages';
import { SCENARIOS, SCENARIO_MAP, TOPIC_CATEGORIES } from '../data/scenarios';
import { analyzeMessageErrors, assessConversation } from '../engine/analyzer';
import { generateCoachReply, generateFullAssessment } from '../engine/conversationEngine';
import {
  isSpeechRecognitionSupported,
  speechService,
  VisemeFrame,
} from '../engine/speechService';
import {
  AppSettings,
  CharacterExpression,
  ConversationMessage,
  LanguageCode,
  ProficiencyLevel,
  SessionRecord,
  TopicCategory,
} from '../types/communication';
import { AnimatedCoach } from './AnimatedCoach';

interface PracticeStudioProps {
  settings: AppSettings;
  selectedLanguage: LanguageCode;
  selectedLevel: ProficiencyLevel;
  selectedTopic: TopicCategory;
  selectedScenarioId: string;
  selectedCharacterId: string;
  onChangeLanguage: (lang: LanguageCode) => void;
  onChangeLevel: (level: ProficiencyLevel) => void;
  onChangeTopic: (topic: TopicCategory) => void;
  onChangeScenarioId: (scenarioId: string) => void;
  onChangeCharacterId: (characterId: string) => void;
  onRecordLiveTurn: (wordCount: number, durationSeconds: number) => void;
  onCompleteSession: (session: SessionRecord) => void;
}

export const PracticeStudio: React.FC<PracticeStudioProps> = ({
  settings,
  selectedLanguage,
  selectedLevel,
  selectedTopic,
  selectedScenarioId,
  selectedCharacterId,
  onChangeLanguage,
  onChangeLevel,
  onChangeTopic,
  onChangeScenarioId,
  onChangeCharacterId,
  onRecordLiveTurn,
  onCompleteSession,
}) => {
  const character = CHARACTER_MAP[selectedCharacterId] ?? AI_CHARACTERS[0];
  const languageConfig = LANGUAGE_MAP[selectedLanguage];
  const topicScenarios = useMemo(
    () => SCENARIOS.filter((s) => s.category === selectedTopic),
    [selectedTopic],
  );
  const scenario = SCENARIO_MAP[selectedScenarioId] ?? topicScenarios[0] ?? SCENARIOS[0];

  const [customScenarioNote, setCustomScenarioNote] = useState('');
  const [showSetupDrawer, setShowSetupDrawer] = useState(true);

  const [messages, setMessages] = useState<ConversationMessage[]>([]);
  const [expression, setExpression] = useState<CharacterExpression>('encouraging');
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [isThinking, setIsThinking] = useState(false);
  const [isAssessing, setIsAssessing] = useState(false);
  const [muted, setMuted] = useState(!settings.autoSpeakResponses);
  const [viseme, setViseme] = useState<VisemeFrame>({ openness: 0, width: 0.52, roundness: 0.1 });

  const [draftText, setDraftText] = useState('');
  const [interimTranscript, setInterimTranscript] = useState('');
  const [micError, setMicError] = useState<string | null>(null);
  const [audioLevel, setAudioLevel] = useState(0);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  const sessionStartRef = useRef<number>(Date.now());
  const draftStartRef = useRef<number | null>(null);
  const voiceConfidenceRef = useRef<number[]>([]);
  const voiceStartTimeRef = useRef<number | null>(null);
  const geminiInteractionIdRef = useRef<string | undefined>(undefined);
  const transcriptEndRef = useRef<HTMLDivElement | null>(null);
  const audioMeterIntervalRef = useRef<number | null>(null);
  const micStreamRef = useRef<MediaStream | null>(null);

  const recognitionSupported = useMemo(() => isSpeechRecognitionSupported(), []);

  useEffect(() => {
    setMuted(!settings.autoSpeakResponses);
  }, [settings.autoSpeakResponses]);

  // Initialize / reset conversation cleanly when character, language, or scenario changes
  const startFreshSession = (speakOpener: boolean) => {
    speechService.stopSpeaking();
    speechService.stopRecognition();
    setIsListening(false);
    setIsThinking(false);
    setInterimTranscript('');
    setDraftText('');
    setMicError(null);
    geminiInteractionIdRef.current = undefined;
    sessionStartRef.current = Date.now();
    setElapsedSeconds(0);
    voiceConfidenceRef.current = [];

    const openerText = character.openers[selectedTopic]?.[selectedLanguage] ??
      character.openers[selectedTopic]['en-US'];

    const initialMsg: ConversationMessage = {
      id: `ai-open-${Date.now()}`,
      sender: 'ai',
      text: openerText,
      timestamp: new Date().toISOString(),
      language: selectedLanguage,
      expression: 'encouraging',
    };

    setMessages([initialMsg]);
    setExpression('encouraging');

    if (speakOpener && !muted) {
      speakMessage(openerText);
    }
  };

  useEffect(() => {
    startFreshSession(false);
    return () => {
      speechService.stopSpeaking();
      speechService.stopRecognition();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedCharacterId, selectedLanguage, selectedTopic, selectedScenarioId]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setElapsedSeconds(Math.floor((Date.now() - sessionStartRef.current) / 1000));
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    transcriptEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, interimTranscript, isThinking]);

  const speakMessage = (text: string) => {
    if (muted) return;
    speechService.speak({
      text,
      language: selectedLanguage,
      pitch: character.voicePitch,
      rate: character.voiceRate * settings.speechRateMultiplier,
      preferredVoiceUri: settings.preferredVoiceUriByLang[selectedLanguage],
      accentPreference: character.accentPreference,
      onStart: () => setIsSpeaking(true),
      onViseme: (frame) => setViseme(frame),
      onEnd: () => {
        setIsSpeaking(false);
        setViseme({ openness: 0, width: 0.52, roundness: 0.1 });
      },
    });
  };

  const stopAudioMeter = () => {
    if (audioMeterIntervalRef.current !== null) {
      window.clearInterval(audioMeterIntervalRef.current);
      audioMeterIntervalRef.current = null;
    }
    if (micStreamRef.current) {
      micStreamRef.current.getTracks().forEach((t) => t.stop());
      micStreamRef.current = null;
    }
    setAudioLevel(0);
  };

  const startAudioMeter = async () => {
    try {
      if (!navigator.mediaDevices?.getUserMedia) return;
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      micStreamRef.current = stream;
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 128;
      source.connect(analyser);
      const data = new Uint8Array(analyser.frequencyBinCount);

      audioMeterIntervalRef.current = window.setInterval(() => {
        analyser.getByteFrequencyData(data);
        const avg = data.reduce((a, b) => a + b, 0) / data.length;
        setAudioLevel(Math.min(1, avg / 90));
      }, 60);
    } catch {
      // Fallback animated pulse while mic is active
      audioMeterIntervalRef.current = window.setInterval(() => {
        setAudioLevel(0.25 + Math.random() * 0.45);
      }, 150);
    }
  };

  const handleToggleMic = () => {
    if (isListening) {
      speechService.stopRecognition();
      stopAudioMeter();
      setIsListening(false);
      setInterimTranscript('');
      return;
    }

    speechService.stopSpeaking();
    setIsSpeaking(false);
    setMicError(null);
    voiceStartTimeRef.current = Date.now();
    voiceConfidenceRef.current = [];

    const stopFn = speechService.startRecognition(selectedLanguage, {
      onInterim: (interim) => {
        setInterimTranscript(interim);
      },
      onFinal: (finalChunk, confidence) => {
        voiceConfidenceRef.current.push(confidence);
        setInterimTranscript('');
        setDraftText((prev) => (prev ? `${prev.trim()} ${finalChunk}` : finalChunk));
      },
      onError: (reason) => {
        setMicError(reason);
        setIsListening(false);
        stopAudioMeter();
      },
      onEnd: () => {
        setIsListening(false);
        setInterimTranscript('');
        stopAudioMeter();
      },
    });

    if (stopFn) {
      setIsListening(true);
      void startAudioMeter();
    }
  };

  const handleSendMessage = async (overrideText?: string, forceMode?: 'voice' | 'text') => {
    const textToSend = (overrideText ?? draftText).trim();
    if (!textToSend || isThinking) return;

    if (isListening) {
      speechService.stopRecognition();
      stopAudioMeter();
      setIsListening(false);
      setInterimTranscript('');
    }

    const inputMode: 'voice' | 'text' =
      forceMode ?? (voiceConfidenceRef.current.length > 0 ? 'voice' : 'text');

    const nowMs = Date.now();
    const durationMs =
      inputMode === 'voice' && voiceStartTimeRef.current
        ? Math.max(1200, nowMs - voiceStartTimeRef.current)
        : draftStartRef.current
          ? Math.max(1500, nowMs - draftStartRef.current)
          : undefined;

    const wordCount = textToSend.split(/\s+/).filter(Boolean).length;
    const wordsPerMinute =
      durationMs && inputMode === 'voice'
        ? Math.max(60, Math.min(220, Math.round((wordCount / durationMs) * 60000)))
        : undefined;

    const avgConf =
      voiceConfidenceRef.current.length > 0
        ? voiceConfidenceRef.current.reduce((a, b) => a + b, 0) / voiceConfidenceRef.current.length
        : undefined;

    const userMessage: ConversationMessage = {
      id: `user-${nowMs}`,
      sender: 'user',
      text: textToSend,
      timestamp: new Date().toISOString(),
      language: selectedLanguage,
      telemetry: {
        inputMode,
        durationMs,
        recognitionConfidence: avgConf,
        wordsPerMinute,
      },
    };

    const nextHistory = [...messages, userMessage];
    setMessages(nextHistory);
    setDraftText('');
    draftStartRef.current = null;
    voiceStartTimeRef.current = null;
    voiceConfidenceRef.current = [];
    onRecordLiveTurn(wordCount, durationMs ? Math.max(10, Math.round(durationMs / 1000)) : 25);

    setIsThinking(true);
    setExpression('thinking');

    const activeKey = settings.useGeminiWhenAvailable ? settings.geminiApiKey : '';

    const reply = await generateCoachReply({
      characterId: character.id,
      language: selectedLanguage,
      level: selectedLevel,
      topic: selectedTopic,
      scenarioId: scenario.id,
      customPrompt: customScenarioNote,
      history: nextHistory,
      userText: textToSend,
      geminiApiKey: activeKey,
      previousInteractionId: geminiInteractionIdRef.current,
    });

    if (reply.interactionId) {
      geminiInteractionIdRef.current = reply.interactionId;
    }

    const aiMessage: ConversationMessage = {
      id: `ai-${Date.now()}`,
      sender: 'ai',
      text: reply.replyText,
      timestamp: new Date().toISOString(),
      language: selectedLanguage,
      expression: reply.expression,
      coachingNote: reply.coachingNote,
    };

    setMessages((prev) => [...prev, aiMessage]);
    setExpression(reply.expression);
    setIsThinking(false);

    if (!muted) {
      speakMessage(reply.replyText);
    }
  };

  const handleFinishSession = async () => {
    const userTurnCount = messages.filter((m) => m.sender === 'user').length;
    if (userTurnCount === 0 || isAssessing) return;

    speechService.stopSpeaking();
    speechService.stopRecognition();
    stopAudioMeter();
    setIsAssessing(true);

    const activeKey = settings.useGeminiWhenAvailable ? settings.geminiApiKey : '';
    const { report, engineUsed } = await generateFullAssessment({
      messages,
      language: selectedLanguage,
      level: selectedLevel,
      topic: selectedTopic,
      geminiApiKey: activeKey,
    });

    const record: SessionRecord = {
      id: `session-${Date.now()}`,
      createdAt: new Date().toISOString(),
      language: selectedLanguage,
      level: selectedLevel,
      topic: selectedTopic,
      scenarioId: scenario.id,
      scenarioTitle: customScenarioNote.trim()
        ? `Custom: ${customScenarioNote.trim().slice(0, 42)}`
        : scenario.title,
      characterId: character.id,
      characterName: character.name,
      durationSeconds: Math.max(15, elapsedSeconds),
      engineUsed,
      messages,
      assessment: report,
    };

    setIsAssessing(false);
    onCompleteSession(record);
  };

  const liveMetrics = useMemo(() => {
    const userMsgs = messages.filter((m) => m.sender === 'user');
    const previewAssessment = assessConversation({
      messages,
      language: selectedLanguage,
      level: selectedLevel,
      topic: selectedTopic,
    });
    const draftFillers = draftText.trim()
      ? analyzeMessageErrors(
          {
            id: 'draft',
            sender: 'user',
            text: draftText,
            timestamp: '',
            language: selectedLanguage,
          },
          selectedLanguage,
          selectedTopic,
        ).filter((e) => e.category === 'hesitation').length
      : 0;

    return {
      turns: userMsgs.length,
      totalWords: previewAssessment.stats.totalWords,
      fillers: previewAssessment.stats.fillerCount + draftFillers,
      liveScore: previewAssessment.overallScore,
    };
  }, [messages, draftText, selectedLanguage, selectedLevel, selectedTopic]);

  const lastAiMessage = [...messages].reverse().find((m) => m.sender === 'ai');

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  return (
    <div className="space-y-5">
      {/* Studio Configuration Header */}
      <section className="rounded-3xl border border-[#E8E4DC] bg-white p-4 shadow-xs sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#0D9488]/10 px-2.5 py-0.5 text-xs font-semibold text-[#0F766E]">
                <Globe2 className="h-3.5 w-3.5" />
                {languageConfig.name} ({languageConfig.nativeName})
              </span>
              <span className="rounded-full bg-[#F3F0EA] px-2.5 py-0.5 text-xs font-semibold capitalize text-[#525866]">
                {selectedLevel}
              </span>
              <span className="hidden rounded-full bg-[#E85D3F]/10 px-2.5 py-0.5 text-xs font-semibold text-[#C84429] sm:inline-flex">
                {TOPIC_CATEGORIES.find((t) => t.id === selectedTopic)?.label}
              </span>
            </div>
            <h1 className="mt-1.5 font-serif-display text-2xl text-[#14171F] sm:text-3xl">
              {scenario.title}
            </h1>
          </div>

          <button
            type="button"
            onClick={() => setShowSetupDrawer((v) => !v)}
            className="inline-flex items-center gap-2 rounded-xl border border-[#E8E4DC] bg-[#FAF8F5] px-3.5 py-2 text-xs font-semibold text-[#14171F] transition hover:bg-[#F3F0EA]"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            {showSetupDrawer ? 'Hide Studio Setup' : 'Change Language / Coach / Topic'}
          </button>
        </div>

        {showSetupDrawer && (
          <div className="mt-4 grid gap-3 border-t border-[#E8E4DC] pt-4 md:grid-cols-2 lg:grid-cols-12">
            {/* Language */}
            <div className="lg:col-span-3">
              <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-[#616775]">
                Practice Language
              </label>
              <select
                value={selectedLanguage}
                onChange={(e) => onChangeLanguage(e.target.value as LanguageCode)}
                className="h-10 w-full rounded-xl border border-[#E8E4DC] bg-[#FAF8F5] px-3 text-sm font-medium text-[#14171F] outline-none focus:border-[#E85D3F]"
              >
                {LANGUAGES.map((lang) => (
                  <option key={lang.code} value={lang.code}>
                    {lang.name} — {lang.nativeName}
                  </option>
                ))}
              </select>
            </div>

            {/* Coach */}
            <div className="lg:col-span-3">
              <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-[#616775]">
                AI Human Coach
              </label>
              <select
                value={selectedCharacterId}
                onChange={(e) => onChangeCharacterId(e.target.value)}
                className="h-10 w-full rounded-xl border border-[#E8E4DC] bg-[#FAF8F5] px-3 text-sm font-medium text-[#14171F] outline-none focus:border-[#E85D3F]"
              >
                {AI_CHARACTERS.map((char) => (
                  <option key={char.id} value={char.id}>
                    {char.name} ({char.role.split('&')[0].trim()})
                  </option>
                ))}
              </select>
            </div>

            {/* Topic Category */}
            <div className="lg:col-span-2">
              <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-[#616775]">
                Topic Mode
              </label>
              <select
                value={selectedTopic}
                onChange={(e) => {
                  const nextTopic = e.target.value as TopicCategory;
                  onChangeTopic(nextTopic);
                  const first = SCENARIOS.find((s) => s.category === nextTopic);
                  if (first) onChangeScenarioId(first.id);
                }}
                className="h-10 w-full rounded-xl border border-[#E8E4DC] bg-[#FAF8F5] px-3 text-sm font-medium text-[#14171F] outline-none focus:border-[#E85D3F]"
              >
                {TOPIC_CATEGORIES.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Scenario */}
            <div className="lg:col-span-2">
              <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-[#616775]">
                Scenario
              </label>
              <select
                value={scenario.id}
                onChange={(e) => onChangeScenarioId(e.target.value)}
                className="h-10 w-full truncate rounded-xl border border-[#E8E4DC] bg-[#FAF8F5] px-2.5 text-xs font-medium text-[#14171F] outline-none focus:border-[#E85D3F]"
              >
                {topicScenarios.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.title}
                  </option>
                ))}
              </select>
            </div>

            {/* Level */}
            <div className="lg:col-span-2">
              <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-[#616775]">
                Level
              </label>
              <select
                value={selectedLevel}
                onChange={(e) => onChangeLevel(e.target.value as ProficiencyLevel)}
                className="h-10 w-full rounded-xl border border-[#E8E4DC] bg-[#FAF8F5] px-2.5 text-xs font-medium text-[#14171F] outline-none focus:border-[#E85D3F]"
              >
                <option value="beginner">Beginner (A2)</option>
                <option value="intermediate">Intermediate (B1-B2)</option>
                <option value="advanced">Advanced (C1-C2)</option>
              </select>
            </div>

            {/* Custom Scenario Note */}
            <div className="md:col-span-2 lg:col-span-12">
              <input
                type="text"
                value={customScenarioNote}
                onChange={(e) => setCustomScenarioNote(e.target.value)}
                placeholder="Optional custom focus (e.g., 'Preparing for a senior frontend interview' or 'Asking a neighbor to lower music politely')..."
                className="w-full rounded-xl border border-[#E8E4DC] bg-[#FAF8F5] px-3.5 py-2 text-xs text-[#14171F] placeholder-[#8C92A0] outline-none focus:border-[#E85D3F]"
              />
            </div>
          </div>
        )}
      </section>

      {/* Main Split Interactive Workspace */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Animated AI Human Stage */}
        <div className="space-y-4 lg:col-span-5">
          <AnimatedCoach
            character={character}
            expression={
              !isThinking && !isSpeaking && draftText.trim().length > 0
                ? 'listening'
                : expression
            }
            isSpeaking={isSpeaking}
            isListening={isListening}
            isThinking={isThinking}
            viseme={viseme}
            audioLevel={audioLevel}
            muted={muted}
            onToggleMute={() => {
              const next = !muted;
              setMuted(next);
              if (next) {
                speechService.stopSpeaking();
                setIsSpeaking(false);
              }
            }}
            canReplay={Boolean(lastAiMessage)}
            onReplayLast={() => {
              if (lastAiMessage) {
                if (muted) setMuted(false);
                speechService.speak({
                  text: lastAiMessage.text,
                  language: selectedLanguage,
                  pitch: character.voicePitch,
                  rate: character.voiceRate * settings.speechRateMultiplier,
                  preferredVoiceUri: settings.preferredVoiceUriByLang[selectedLanguage],
                  accentPreference: character.accentPreference,
                  onStart: () => setIsSpeaking(true),
                  onViseme: (frame) => setViseme(frame),
                  onEnd: () => {
                    setIsSpeaking(false);
                    setViseme({ openness: 0, width: 0.52, roundness: 0.1 });
                  },
                });
              }
            }}
          />

          {/* Scenario Coaching Brief */}
          <div className="rounded-2xl border border-[#E8E4DC] bg-white p-4 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-[#616775]">
                Session Goal
              </span>
              <span className="text-xs font-medium text-[#0D9488]">
                {character.speakingStyle}
              </span>
            </div>
            <p className="mt-1.5 text-sm leading-relaxed text-[#14171F]">{scenario.goal}</p>
            <div className="mt-3 rounded-xl bg-[#FAF8F5] px-3 py-2.5 text-xs text-[#525866]">
              <strong className="text-[#14171F]">Language Tip: </strong>
              {languageConfig.culturalTip}
            </div>
          </div>
        </div>

        {/* Right: Interactive Conversation & Voice/Text Controls */}
        <div className="flex flex-col rounded-3xl border border-[#E8E4DC] bg-white shadow-xs lg:col-span-7">
          {/* Telemetry Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E8E4DC] px-4 py-3 sm:px-5">
            <div className="flex flex-wrap items-center gap-3 text-xs text-[#525866]">
              <span className="inline-flex items-center gap-1.5 font-mono-code font-semibold text-[#14171F]">
                <Clock className="h-3.5 w-3.5 text-[#E85D3F]" />
                {formatTimer(elapsedSeconds)}
              </span>
              <span>•</span>
              <span>
                <strong className="text-[#14171F]">{liveMetrics.turns}</strong> turns
              </span>
              <span>•</span>
              <span>
                <strong className="text-[#14171F]">{liveMetrics.totalWords}</strong> words
              </span>
              <span>•</span>
              <span>
                Fillers:{' '}
                <strong
                  className={
                    liveMetrics.fillers > 2 ? 'text-[#D97706]' : 'text-[#0D9488]'
                  }
                >
                  {liveMetrics.fillers}
                </strong>
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => startFreshSession(true)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#E8E4DC] px-3 py-1.5 text-xs font-semibold text-[#525866] transition hover:bg-[#FAF8F5] hover:text-[#14171F]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset
              </button>
              <button
                type="button"
                disabled={liveMetrics.turns === 0 || isAssessing}
                onClick={handleFinishSession}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#E85D3F] px-3.5 py-1.5 text-xs font-semibold text-white shadow-xs transition hover:bg-[#D14A2E] disabled:cursor-not-allowed disabled:opacity-45"
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                {isAssessing ? 'Scoring…' : 'Finish & Assess'}
              </button>
            </div>
          </div>

          {/* Conversation Messages */}
          <div className="flex-1 space-y-4 overflow-y-auto px-4 py-5 sm:px-5" style={{ maxHeight: '420px', minHeight: '300px' }}>
            {messages.map((msg) => {
              const isAi = msg.sender === 'ai';
              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${isAi ? 'items-start' : 'items-end'}`}
                >
                  <div className="mb-1 flex items-center gap-2 text-[11px] font-medium text-[#616775]">
                    <span>{isAi ? character.name : 'You'}</span>
                    {!isAi && msg.telemetry?.inputMode === 'voice' && (
                      <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                        Voice{msg.telemetry.wordsPerMinute ? ` · ${msg.telemetry.wordsPerMinute} WPM` : ''}
                      </span>
                    )}
                  </div>
                  <div
                    className={`max-w-[88%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                      isAi
                        ? 'rounded-tl-sm border border-[#E8E4DC] bg-[#FAF8F5] text-[#14171F]'
                        : 'rounded-tr-sm bg-[#14171F] text-white'
                    }`}
                  >
                    <p>{msg.text}</p>
                    {isAi && (
                      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-black/5 pt-2">
                        {msg.coachingNote ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#0F766E]">
                            <Sparkles className="h-3 w-3" />
                            {msg.coachingNote}
                          </span>
                        ) : (
                          <span className="text-[11px] text-[#8C92A0]">
                            Click Listen to hear phrasing
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            if (muted) setMuted(false);
                            speechService.speak({
                              text: msg.text,
                              language: selectedLanguage,
                              pitch: character.voicePitch,
                              rate: character.voiceRate * settings.speechRateMultiplier,
                              preferredVoiceUri: settings.preferredVoiceUriByLang[selectedLanguage],
                              accentPreference: character.accentPreference,
                              onStart: () => setIsSpeaking(true),
                              onViseme: (frame) => setViseme(frame),
                              onEnd: () => {
                                setIsSpeaking(false);
                                setViseme({ openness: 0, width: 0.52, roundness: 0.1 });
                              },
                            });
                          }}
                          className="inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-[11px] font-semibold text-[#525866] transition hover:bg-black/5 hover:text-[#14171F]"
                        >
                          <Volume2 className="h-3 w-3" />
                          Listen
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}

            {isThinking && (
              <div className="flex items-start">
                <div className="rounded-2xl rounded-tl-sm border border-[#E8E4DC] bg-[#FAF8F5] px-4 py-3 text-xs font-medium text-[#616775]">
                  {character.name} is thinking…
                </div>
              </div>
            )}

            {interimTranscript && (
              <div className="flex justify-end">
                <div className="max-w-[85%] rounded-2xl border border-dashed border-emerald-400 bg-emerald-50/70 px-4 py-2.5 text-sm italic text-emerald-900">
                  {interimTranscript}…
                </div>
              </div>
            )}

            <div ref={transcriptEndRef} />
          </div>

          {/* Starter Prompts & Input Composer */}
          <div className="border-t border-[#E8E4DC] bg-[#FAF8F5]/75 p-4 sm:p-5">
            {/* Suggested Starters */}
            <div className="mb-3">
              <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2 text-[11px] font-semibold text-[#616775]">
                <span className="inline-flex items-center gap-1.5">
                  <Lightbulb className="h-3.5 w-3.5 text-[#D97706]" />
                  <span>Need an idea? Click a starter in {languageConfig.name}:</span>
                </span>
                <button
                  type="button"
                  onClick={() => void handleSendMessage('Can you give me an example?', 'text')}
                  disabled={isThinking}
                  className="rounded-lg bg-white px-2.5 py-1 text-[11px] font-semibold text-[#0F766E] border border-[#0D9488]/25 hover:bg-[#0D9488]/10 disabled:opacity-45"
                >
                  Ask Coach for Example
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {languageConfig.starterHints[selectedTopic].map((hint, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      setDraftText(hint);
                      draftStartRef.current = Date.now();
                    }}
                    className="max-w-full truncate rounded-xl border border-[#E8E4DC] bg-white px-3 py-1.5 text-left text-xs text-[#3F4552] transition hover:border-[#E85D3F]/50 hover:text-[#14171F]"
                    title={hint}
                  >
                    “{hint}”
                  </button>
                ))}
              </div>
            </div>

            {micError && (
              <div className="mb-3 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-900">
                {micError}
              </div>
            )}

            <div className="flex items-end gap-2">
              <button
                type="button"
                onClick={handleToggleMic}
                disabled={!recognitionSupported}
                title={
                  recognitionSupported
                    ? isListening
                      ? 'Stop voice input'
                      : `Speak in ${languageConfig.name}`
                    : 'Speech recognition requires Chrome/Edge; type below anytime'
                }
                className={`flex h-11 shrink-0 items-center gap-2 rounded-2xl px-3.5 text-xs font-semibold transition ${
                  isListening
                    ? 'bg-emerald-600 text-white shadow-sm ring-4 ring-emerald-500/20'
                    : 'border border-[#E8E4DC] bg-white text-[#14171F] hover:bg-[#F3F0EA] disabled:cursor-not-allowed disabled:opacity-45'
                }`}
              >
                {isListening ? (
                  <>
                    <MicOff className="h-4 w-4" />
                    <span className="hidden sm:inline">Stop Mic</span>
                  </>
                ) : (
                  <>
                    <Mic className="h-4 w-4 text-[#E85D3F]" />
                    <span className="hidden sm:inline">Voice</span>
                  </>
                )}
              </button>

              <textarea
                rows={2}
                value={draftText}
                onChange={(e) => {
                  if (!draftStartRef.current && e.target.value.trim()) {
                    draftStartRef.current = Date.now();
                  }
                  setDraftText(e.target.value);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    void handleSendMessage();
                  }
                }}
                placeholder={`Speak with your mic or type your response in ${languageConfig.name}…`}
                className="min-h-[44px] flex-1 resize-none rounded-2xl border border-[#E8E4DC] bg-white px-3.5 py-2.5 text-sm text-[#14171F] placeholder-[#8C92A0] outline-none focus:border-[#14171F]"
              />

              <button
                type="button"
                disabled={!draftText.trim() || isThinking}
                onClick={() => void handleSendMessage()}
                className="flex h-11 shrink-0 items-center gap-2 rounded-2xl bg-[#14171F] px-4 text-xs font-semibold text-white transition hover:bg-[#272C3A] disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Send className="h-4 w-4" />
                <span className="hidden sm:inline">Send</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
