import React, { useEffect, useState } from 'react';
import { Download, RotateCcw, Sparkles, Volume2, X } from 'lucide-react';
import { LANGUAGES, LANGUAGE_MAP } from '../data/languages';
import { listVoicesForLanguage, speechService, VoiceOption } from '../engine/speechService';
import { AppSettings, LanguageCode, SessionRecord } from '../types/communication';

interface SettingsModalProps {
  open: boolean;
  settings: AppSettings;
  selectedLanguage: LanguageCode;
  sessions: SessionRecord[];
  onClose: () => void;
  onSaveSettings: (next: AppSettings) => void;
  onResetDemoData: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  open,
  settings,
  selectedLanguage,
  sessions,
  onClose,
  onSaveSettings,
  onResetDemoData,
}) => {
  const [draft, setDraft] = useState<AppSettings>(settings);
  const [voiceLang, setVoiceLang] = useState<LanguageCode>(selectedLanguage);
  const [voices, setVoices] = useState<VoiceOption[]>([]);

  useEffect(() => {
    setDraft(settings);
    setVoiceLang(selectedLanguage);
  }, [settings, selectedLanguage, open]);

  useEffect(() => {
    if (!open) return;
    const refreshVoices = () => setVoices(listVoicesForLanguage(voiceLang));
    refreshVoices();
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.addEventListener?.('voiceschanged', refreshVoices);
      return () => {
        window.speechSynthesis.removeEventListener?.('voiceschanged', refreshVoices);
      };
    }
    return undefined;
  }, [open, voiceLang]);

  if (!open) return null;

  const handleExport = () => {
    const blob = new Blob([JSON.stringify(sessions, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `speakcraft-progress-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
      <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-3xl border border-[#E8E4DC] bg-white p-6 shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#E8E4DC] pb-4">
          <div>
            <h2 className="font-serif-display text-2xl text-[#14171F]">Studio Settings</h2>
            <p className="text-xs text-[#616775]">
              Configure AI dialogue engine, browser voices, and progress backups.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-2 text-[#616775] hover:bg-[#FAF8F5] hover:text-[#14171F]"
            aria-label="Close settings"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-5 space-y-5">
          {/* AI Engine Section */}
          <div className="rounded-2xl border border-[#E8E4DC] bg-[#FAF8F5] p-4">
            <div className="flex items-center gap-2 text-sm font-bold text-[#14171F]">
              <Sparkles className="h-4 w-4 text-[#4F46E5]" />
              AI Coaching Engine
            </div>
            <p className="mt-1 text-xs leading-relaxed text-[#525866]">
              SpeakCraft works immediately out-of-the-box with its built-in multilingual engine. Optionally add a Google Gemini API key below (stored only in your browser) to unlock live{' '}
              <code className="font-mono-code">gemini-4-hydrogen</code> conversations and LLM scoring.
            </p>
            <input
              type="password"
              value={draft.geminiApiKey}
              onChange={(e) => setDraft({ ...draft, geminiApiKey: e.target.value })}
              placeholder="Optional Gemini API Key (AIza...)"
              className="mt-3 w-full rounded-xl border border-[#E8E4DC] bg-white px-3 py-2 font-mono-code text-xs text-[#14171F] outline-none focus:border-[#4F46E5]"
            />
            <label className="mt-2.5 flex items-center gap-2 text-xs font-medium text-[#14171F]">
              <input
                type="checkbox"
                checked={draft.useGeminiWhenAvailable}
                onChange={(e) =>
                  setDraft({ ...draft, useGeminiWhenAvailable: e.target.checked })
                }
                className="rounded accent-[#4F46E5]"
              />
              Use Gemini 4 Hydrogen when API key is present
            </label>
          </div>

          {/* Speech & Voice Section */}
          <div className="rounded-2xl border border-[#E8E4DC] bg-[#FAF8F5] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold text-[#14171F]">Voice & Playback</span>
              <label className="flex items-center gap-2 text-xs font-medium text-[#14171F]">
                <input
                  type="checkbox"
                  checked={draft.autoSpeakResponses}
                  onChange={(e) =>
                    setDraft({ ...draft, autoSpeakResponses: e.target.checked })
                  }
                  className="rounded accent-[#0D9488]"
                />
                Auto-speak AI coach replies
              </label>
            </div>

            <div>
              <div className="mb-1 flex justify-between text-xs font-medium text-[#525866]">
                <span>Daily Practice Goal</span>
                <span className="font-mono-code font-semibold text-[#14171F]">
                  {draft.dailyGoalMinutes} min/day
                </span>
              </div>
              <input
                type="range"
                min="5"
                max="30"
                step="5"
                value={draft.dailyGoalMinutes}
                onChange={(e) =>
                  setDraft({ ...draft, dailyGoalMinutes: parseInt(e.target.value, 10) })
                }
                className="w-full accent-[#E85D3F]"
              />
            </div>

            <div>
              <div className="mb-1 flex justify-between text-xs font-medium text-[#525866]">
                <span>Speaking Pace Multiplier</span>
                <span className="font-mono-code font-semibold text-[#14171F]">
                  {draft.speechRateMultiplier.toFixed(2)}x
                </span>
              </div>
              <input
                type="range"
                min="0.75"
                max="1.25"
                step="0.05"
                value={draft.speechRateMultiplier}
                onChange={(e) =>
                  setDraft({ ...draft, speechRateMultiplier: parseFloat(e.target.value) })
                }
                className="w-full accent-[#14171F]"
              />
            </div>

            <div className="grid gap-2 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-[#616775]">
                  Language
                </label>
                <select
                  value={voiceLang}
                  onChange={(e) => setVoiceLang(e.target.value as LanguageCode)}
                  className="w-full rounded-xl border border-[#E8E4DC] bg-white px-2.5 py-2 text-xs font-medium"
                >
                  {LANGUAGES.map((l) => (
                    <option key={l.code} value={l.code}>
                      {l.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-[#616775]">
                  Preferred System Voice
                </label>
                <select
                  value={draft.preferredVoiceUriByLang[voiceLang] ?? ''}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      preferredVoiceUriByLang: {
                        ...draft.preferredVoiceUriByLang,
                        [voiceLang]: e.target.value || undefined,
                      },
                    })
                  }
                  className="w-full rounded-xl border border-[#E8E4DC] bg-white px-2.5 py-2 text-xs font-medium"
                >
                  <option value="">Auto-select best voice</option>
                  {voices.map((v) => (
                    <option key={v.uri} value={v.uri}>
                      {v.name} ({v.lang})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <button
              type="button"
              onClick={() =>
                speechService.speak({
                  text: LANGUAGE_MAP[voiceLang].sampleGreetings.intermediate,
                  language: voiceLang,
                  rate: draft.speechRateMultiplier,
                  preferredVoiceUri: draft.preferredVoiceUriByLang[voiceLang],
                })
              }
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#E8E4DC] bg-white px-3 py-1.5 text-xs font-semibold text-[#14171F] hover:bg-[#F3F0EA]"
            >
              <Volume2 className="h-3.5 w-3.5 text-[#0D9488]" />
              Test {LANGUAGE_MAP[voiceLang].name} Voice
            </button>
          </div>

          {/* Data Management */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#E8E4DC] bg-[#FAF8F5] p-4">
            <button
              type="button"
              onClick={handleExport}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#E8E4DC] bg-white px-3 py-2 text-xs font-semibold text-[#14171F] hover:bg-[#F3F0EA]"
            >
              <Download className="h-3.5 w-3.5" />
              Export Progress JSON
            </button>

            <button
              type="button"
              onClick={onResetDemoData}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#E8E4DC] bg-white px-3 py-2 text-xs font-semibold text-[#525866] hover:bg-[#F3F0EA]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Restore Sample Journey
            </button>
          </div>
        </div>

        <div className="mt-6 flex justify-end gap-2 border-t border-[#E8E4DC] pt-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl px-4 py-2 text-xs font-semibold text-[#525866] hover:bg-[#FAF8F5]"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              onSaveSettings(draft);
              onClose();
            }}
            className="rounded-xl bg-[#14171F] px-5 py-2 text-xs font-semibold text-white hover:bg-[#272C3A]"
          >
            Save Settings
          </button>
        </div>
      </div>
    </div>
  );
};
