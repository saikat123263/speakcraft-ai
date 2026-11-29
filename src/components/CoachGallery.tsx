import React, { useState } from 'react';
import { ArrowRight, Globe2, Volume2 } from 'lucide-react';
import { AI_CHARACTERS } from '../data/characters';
import { LANGUAGES, LANGUAGE_MAP } from '../data/languages';
import { TOPIC_CATEGORIES } from '../data/scenarios';
import { speechService, VisemeFrame } from '../engine/speechService';
import { AppSettings, LanguageCode } from '../types/communication';
import { AnimatedCoach } from './AnimatedCoach';

interface CoachGalleryProps {
  selectedLanguage: LanguageCode;
  settings: AppSettings;
  onSelectCoachAndLanguage: (characterId: string, language: LanguageCode) => void;
}

export const CoachGallery: React.FC<CoachGalleryProps> = ({
  selectedLanguage,
  settings,
  onSelectCoachAndLanguage,
}) => {
  const [previewLang, setPreviewLang] = useState<LanguageCode>(selectedLanguage);
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const [viseme, setViseme] = useState<VisemeFrame>({ openness: 0, width: 0.52, roundness: 0.1 });

  const handlePreviewVoice = (charId: string) => {
    const char = AI_CHARACTERS.find((c) => c.id === charId);
    if (!char) return;
    const text = char.openers.daily[previewLang] ?? char.openers.daily['en-US'];

    speechService.speak({
      text,
      language: previewLang,
      pitch: char.voicePitch,
      rate: char.voiceRate * settings.speechRateMultiplier,
      preferredVoiceUri: settings.preferredVoiceUriByLang[previewLang],
      accentPreference: char.accentPreference,
      onStart: () => setSpeakingId(char.id),
      onViseme: (frame) => setViseme(frame),
      onEnd: () => {
        setSpeakingId(null);
        setViseme({ openness: 0, width: 0.52, roundness: 0.1 });
      },
    });
  };

  return (
    <div className="space-y-8">
      {/* Supported Languages Grid */}
      <section className="rounded-3xl border border-[#E8E4DC] bg-white p-6 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="flex items-center gap-2 font-serif-display text-3xl text-[#14171F]">
              <Globe2 className="h-6 w-6 text-[#0D9488]" />
              8 Multilingual Coaching Environments
            </h1>
            <p className="mt-1 text-sm text-[#525866]">
              Choose a preview language below to hear each animated AI human coach speak naturally before entering the Practice Studio.
            </p>
          </div>
        </div>

        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {LANGUAGES.map((lang) => {
            const active = previewLang === lang.code;
            return (
              <button
                key={lang.code}
                type="button"
                onClick={() => setPreviewLang(lang.code)}
                className={`rounded-2xl border p-4 text-left transition ${
                  active
                    ? 'border-[#14171F] bg-[#14171F] text-white shadow-sm'
                    : 'border-[#E8E4DC] bg-[#FAF8F5] text-[#14171F] hover:border-[#14171F]/35'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono-code text-xs font-bold opacity-75">
                    {lang.shortCode} · {lang.regionLabel}
                  </span>
                </div>
                <div className="mt-1.5 text-base font-bold">{lang.name}</div>
                <div className={`text-sm ${active ? 'text-white/80' : 'text-[#525866]'}`}>
                  {lang.nativeName}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Animated Human Coaches */}
      <section className="grid gap-6 md:grid-cols-2">
        {AI_CHARACTERS.map((char) => {
          const isSpeaking = speakingId === char.id;
          return (
            <div
              key={char.id}
              className="flex flex-col justify-between rounded-3xl border border-[#E8E4DC] bg-white p-5 shadow-xs"
            >
              <div className="space-y-4">
                <AnimatedCoach
                  character={char}
                  expression={isSpeaking ? 'encouraging' : 'neutral'}
                  isSpeaking={isSpeaking}
                  isListening={false}
                  isThinking={false}
                  viseme={
                    isSpeaking
                      ? viseme
                      : { openness: 0, width: 0.52, roundness: 0.1 }
                  }
                  compact
                />

                <div>
                  <div className="flex flex-col gap-1">
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="text-xl font-bold text-[#14171F]">{char.name}</h2>
                      <span className="shrink-0 rounded-full bg-[#FAF8F5] px-2.5 py-0.5 text-[11px] font-semibold text-[#525866]">
                        {char.speakingStyle}
                      </span>
                    </div>
                    <p className="text-xs font-semibold text-[#E85D3F]">{char.role}</p>
                  </div>
                  <p className="mt-2 text-sm leading-relaxed text-[#525866]">{char.bio}</p>

                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {char.specialties.map((spec) => (
                      <span
                        key={spec}
                        className="rounded-lg bg-[#F3F0EA] px-2.5 py-1 text-xs font-semibold text-[#14171F]"
                      >
                        {TOPIC_CATEGORIES.find((t) => t.id === spec)?.label}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <div className="mt-5 flex flex-wrap items-center gap-2.5 border-t border-[#E8E4DC] pt-4">
                <button
                  type="button"
                  onClick={() => handlePreviewVoice(char.id)}
                  className="inline-flex items-center gap-2 rounded-2xl border border-[#E8E4DC] bg-[#FAF8F5] px-4 py-2 text-xs font-semibold text-[#14171F] transition hover:bg-[#F3F0EA]"
                >
                  <Volume2 className="h-4 w-4 text-[#0D9488]" />
                  Preview in {LANGUAGE_MAP[previewLang].name}
                </button>
                <button
                  type="button"
                  onClick={() => onSelectCoachAndLanguage(char.id, previewLang)}
                  className="ml-auto inline-flex items-center gap-1.5 rounded-2xl bg-[#14171F] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#272C3A]"
                >
                  Practice with {char.name.split(' ')[0]}
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          );
        })}
      </section>
    </div>
  );
};
