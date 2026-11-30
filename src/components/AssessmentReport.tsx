import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Sparkles,
  Volume2,
  BookOpen,
  Target,
} from 'lucide-react';
import { CHARACTER_MAP } from '../data/characters';
import { LANGUAGE_MAP } from '../data/languages';
import { speechService } from '../engine/speechService';
import {
  AppSettings,
  DimensionScores,
  ErrorCategory,
  SessionRecord,
  TopicCategory,
} from '../types/communication';

interface AssessmentReportProps {
  sessions: SessionRecord[];
  activeSessionId: string | null;
  onSelectSession: (sessionId: string) => void;
  onPracticeTopic: (topic: TopicCategory) => void;
  settings: AppSettings;
}

const DIMENSION_META: Array<{ key: keyof DimensionScores; label: string; color: string }> = [
  { key: 'fluency', label: 'Fluency', color: '#0D9488' },
  { key: 'confidence', label: 'Confidence', color: '#E85D3F' },
  { key: 'grammar', label: 'Grammar', color: '#4F46E5' },
  { key: 'vocabulary', label: 'Vocabulary', color: '#D97706' },
  { key: 'pronunciation', label: 'Pronunciation', color: '#0284C7' },
  { key: 'clarity', label: 'Clarity', color: '#16A34A' },
];

const ERROR_CATEGORY_LABELS: Record<ErrorCategory, { label: string; badge: string }> = {
  grammar: { label: 'Grammar Error', badge: 'bg-rose-50 text-rose-700 border-rose-200' },
  word_usage: { label: 'Word Usage', badge: 'bg-amber-50 text-amber-800 border-amber-200' },
  hesitation: { label: 'Hesitation / Filler', badge: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
  unclear: { label: 'Unclear / Hedging', badge: 'bg-orange-50 text-orange-800 border-orange-200' },
};

function renderHighlightedSentence(
  sentence: string,
  flagged: string,
  startIndex?: number,
  endIndex?: number,
): React.ReactNode {
  if (
    typeof startIndex === 'number' &&
    typeof endIndex === 'number' &&
    startIndex >= 0 &&
    endIndex > startIndex &&
    endIndex <= sentence.length
  ) {
    return (
      <>
        <span>{sentence.slice(0, startIndex)}</span>
        <mark className="rounded bg-[#E85D3F]/20 px-1 py-0.5 font-semibold text-[#9A2E19]">
          {sentence.slice(startIndex, endIndex)}
        </mark>
        <span>{sentence.slice(endIndex)}</span>
      </>
    );
  }
  if (!flagged || !sentence.includes(flagged)) {
    return <span>{sentence}</span>;
  }
  const idx = sentence.indexOf(flagged);
  return (
    <>
      <span>{sentence.slice(0, idx)}</span>
      <mark className="rounded bg-[#E85D3F]/20 px-1 py-0.5 font-semibold text-[#9A2E19]">
        {flagged}
      </mark>
      <span>{sentence.slice(idx + flagged.length)}</span>
    </>
  );
}

const RadarChart: React.FC<{ dimensions: DimensionScores }> = ({ dimensions }) => {
  const cx = 140;
  const cy = 140;
  const maxR = 92;
  const axes = DIMENSION_META;

  const pointAt = (index: number, valueRatio: number) => {
    const angle = (-Math.PI / 2) + (index * 2 * Math.PI) / axes.length;
    return {
      x: cx + Math.cos(angle) * maxR * valueRatio,
      y: cy + Math.sin(angle) * maxR * valueRatio,
    };
  };

  const rings = [0.25, 0.5, 0.75, 1];
  const dataPoints = axes.map((a, i) => pointAt(i, Math.max(0.1, dimensions[a.key] / 100)));
  const polygonStr = dataPoints.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');

  return (
    <svg viewBox="0 0 280 280" className="mx-auto w-full max-w-[290px]">
      {rings.map((r) => {
        const pts = axes.map((_, i) => pointAt(i, r));
        return (
          <polygon
            key={r}
            points={pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ')}
            fill="none"
            stroke="#E8E4DC"
            strokeWidth="1"
          />
        );
      })}
      {axes.map((axis, i) => {
        const outer = pointAt(i, 1);
        const labelPt = pointAt(i, 1.24);
        return (
          <g key={axis.key}>
            <line x1={cx} y1={cy} x2={outer.x} y2={outer.y} stroke="#E8E4DC" strokeWidth="1" />
            <text
              x={labelPt.x}
              y={labelPt.y}
              textAnchor="middle"
              dominantBaseline="middle"
              className="fill-[#525866] text-[10px] font-semibold"
            >
              {axis.label}
            </text>
          </g>
        );
      })}
      <polygon
        points={polygonStr}
        fill="rgba(232, 93, 63, 0.18)"
        stroke="#E85D3F"
        strokeWidth="2.4"
      />
      {dataPoints.map((pt, i) => (
        <circle
          key={axes[i].key}
          cx={pt.x}
          cy={pt.y}
          r="4.2"
          fill="#14171F"
          stroke="#FFFFFF"
          strokeWidth="1.5"
        />
      ))}
    </svg>
  );
};

export const AssessmentReport: React.FC<AssessmentReportProps> = ({
  sessions,
  activeSessionId,
  onSelectSession,
  onPracticeTopic,
  settings,
}) => {
  const [errorFilter, setErrorFilter] = useState<'all' | ErrorCategory>('all');
  const ordered = useMemo(
    () =>
      [...sessions].sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
      ),
    [sessions],
  );

  const session =
    ordered.find((s) => s.id === activeSessionId) ?? ordered[0] ?? null;

  if (!session) {
    return (
      <div className="rounded-3xl border border-[#E8E4DC] bg-white p-10 text-center">
        <h2 className="font-serif-display text-3xl text-[#14171F]">No Sessions Assessed Yet</h2>
        <p className="mx-auto mt-2 max-w-md text-sm text-[#616775]">
          Complete a quick conversation in the Practice Studio to generate your 6-dimension score, error breakdown, and personalized rewrites.
        </p>
        <button
          type="button"
          onClick={() => onPracticeTopic('daily')}
          className="mt-5 inline-flex items-center gap-2 rounded-2xl bg-[#14171F] px-5 py-2.5 text-sm font-semibold text-white"
        >
          Start First Practice
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    );
  }

  const { assessment } = session;
  const langConfig = LANGUAGE_MAP[session.language];
  const character = CHARACTER_MAP[session.characterId];
  const filteredErrors =
    errorFilter === 'all'
      ? assessment.errors
      : assessment.errors.filter((e) => e.category === errorFilter);

  const speakSentence = (text: string) => {
    speechService.speak({
      text,
      language: session.language,
      pitch: character?.voicePitch ?? 1,
      rate: (character?.voiceRate ?? 0.96) * settings.speechRateMultiplier,
      preferredVoiceUri: settings.preferredVoiceUriByLang[session.language],
      accentPreference: character?.accentPreference,
    });
  };

  return (
    <div className="space-y-6">
      {/* Header + Session Selector */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-[#E8E4DC] bg-white p-5 shadow-xs">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-[#14171F] px-2.5 py-0.5 text-xs font-semibold text-white">
              {langConfig?.name ?? session.language}
            </span>
            <span className="rounded-full bg-[#F3F0EA] px-2.5 py-0.5 text-xs font-semibold text-[#525866]">
              Coach: {session.characterName}
            </span>
            {session.isDemo && (
              <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-800">
                Sample Baseline Session
              </span>
            )}
          </div>
          <h1 className="mt-2 font-serif-display text-3xl text-[#14171F]">
            {session.scenarioTitle}
          </h1>
          <p className="mt-1 text-sm text-[#525866]">{assessment.summary}</p>
        </div>

        <div className="min-w-[230px]">
          <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-[#616775]">
            Inspect Session
          </label>
          <select
            value={session.id}
            onChange={(e) => onSelectSession(e.target.value)}
            className="w-full rounded-xl border border-[#E8E4DC] bg-[#FAF8F5] px-3 py-2 text-xs font-semibold text-[#14171F] outline-none"
          >
            {ordered.map((s) => (
              <option key={s.id} value={s.id}>
                {new Date(s.createdAt).toLocaleDateString()} — {s.scenarioTitle} ({s.assessment.overallScore}/100)
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Overall Score + 6-Dimension Radar */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="flex flex-col justify-between rounded-3xl border border-[#E8E4DC] bg-[#14171F] p-6 text-white lg:col-span-4">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-white/60">
              Communication Score
            </span>
            <div className="mt-4 flex items-baseline gap-3">
              <span className="font-mono-code text-6xl font-bold tracking-tight">
                {assessment.overallScore}
              </span>
              <span className="text-lg text-white/55">/ 100</span>
            </div>
            <div className="mt-3 inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-[#FDBA74]">
              <Sparkles className="h-3.5 w-3.5" />
              {assessment.cefrBand} · {assessment.readinessLabel}
            </div>
          </div>

          <div className="mt-6 grid grid-cols-2 gap-3 border-t border-white/10 pt-5 text-xs">
            <div>
              <div className="text-white/55">Words Spoken</div>
              <div className="mt-0.5 font-mono-code text-base font-semibold">
                {assessment.stats.totalWords}
              </div>
            </div>
            <div>
              <div className="text-white/55">Lexical Variety</div>
              <div className="mt-0.5 font-mono-code text-base font-semibold">
                {Math.round(assessment.stats.lexicalDiversity * 100)}%
              </div>
            </div>
            <div>
              <div className="text-white/55">Avg. Pace</div>
              <div className="mt-0.5 font-mono-code text-base font-semibold">
                {assessment.stats.averageWpm} WPM
              </div>
            </div>
            <div>
              <div className="text-white/55">Issues Found</div>
              <div className="mt-0.5 font-mono-code text-base font-semibold">
                {assessment.errors.length}
              </div>
            </div>
          </div>

          <p className="mt-4 text-[11px] text-white/55">
            Pronunciation metric:{' '}
            {assessment.pronunciationSource === 'voice_capture'
              ? 'Measured from live speech recognition confidence.'
              : assessment.pronunciationSource === 'hybrid'
                ? 'Combined from voice capture and phrasing flow.'
                : 'Estimated from text pacing & articulation complexity (use Voice mode for live phonetic capture).'}
          </p>
        </div>

        <div className="grid gap-6 rounded-3xl border border-[#E8E4DC] bg-white p-6 shadow-xs sm:grid-cols-2 lg:col-span-8">
          <div className="flex flex-col items-center justify-center">
            <h2 className="mb-2 text-xs font-bold uppercase tracking-wider text-[#616775]">
              6-Dimension Profile
            </h2>
            <RadarChart dimensions={assessment.dimensions} />
          </div>

          <div className="space-y-3.5 self-center">
            {DIMENSION_META.map((dim) => {
              const score = assessment.dimensions[dim.key];
              const reason = assessment.dimensionReasons?.[dim.key];
              return (
                <div key={dim.key}>
                  <div className="mb-1 flex items-center justify-between text-xs font-semibold">
                    <span className="text-[#14171F]">{dim.label}</span>
                    <span className="font-mono-code text-[#14171F]">{score}/100</span>
                  </div>
                  <div className="h-2.5 overflow-hidden rounded-full bg-[#F3F0EA]">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{ width: `${score}%`, backgroundColor: dim.color }}
                    />
                  </div>
                  {reason && (
                    <p className="mt-1 text-[11px] text-[#616775]">{reason}</p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Error Analysis */}
      <section className="rounded-3xl border border-[#E8E4DC] bg-white p-6 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 font-serif-display text-2xl text-[#14171F]">
              <AlertCircle className="h-5 w-5 text-[#E85D3F]" />
              Error Analysis
            </h2>
            <p className="text-xs text-[#616775]">
              Grammar mistakes, awkward word usage, hesitation fillers, and unclear sentences flagged from your turns.
            </p>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {(
              [
                ['all', `All (${assessment.errors.length})`],
                ['grammar', 'Grammar'],
                ['word_usage', 'Word Usage'],
                ['hesitation', 'Hesitation'],
                ['unclear', 'Unclear'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setErrorFilter(key)}
                className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                  errorFilter === key
                    ? 'bg-[#14171F] text-white'
                    : 'bg-[#FAF8F5] text-[#525866] hover:bg-[#F3F0EA]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {filteredErrors.length === 0 ? (
          <div className="mt-5 flex items-center gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 text-sm text-emerald-900">
            <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
            <span>
              Zero issues detected in this category! Check the elevated sentence rewrites below to sharpen tone even further.
            </span>
          </div>
        ) : (
          <div className="mt-5 grid gap-3.5 md:grid-cols-2">
            {filteredErrors.map((err) => {
              const catMeta = ERROR_CATEGORY_LABELS[err.category];
              return (
                <div
                  key={err.id}
                  className="rounded-2xl border border-[#E8E4DC] bg-[#FAF8F5] p-4"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${catMeta.badge}`}
                    >
                      {catMeta.label}
                    </span>
                    <span className="text-[11px] font-semibold uppercase tracking-wide text-[#616775]">
                      {err.severity.replace('_', ' ')}
                    </span>
                  </div>
                  <p className="mt-2.5 text-sm leading-relaxed text-[#14171F]">
                    {renderHighlightedSentence(
                      err.originalSentence,
                      err.flaggedSegment,
                      err.startIndex,
                      err.endIndex,
                    )}
                  </p>
                  <p className="mt-2 text-xs text-[#525866]">{err.explanation}</p>
                  <div className="mt-2.5 flex items-center gap-2 rounded-xl bg-white px-3 py-2 text-xs">
                    <span className="font-semibold text-[#0D9488]">Suggested fix:</span>
                    <span className="font-medium text-[#14171F]">{err.suggestedCorrection}</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Personalized Feedback: Rewrites & Vocabulary Upgrades */}
      <div className="grid gap-6 lg:grid-cols-12">
        <section className="rounded-3xl border border-[#E8E4DC] bg-white p-6 shadow-xs lg:col-span-7">
          <h2 className="flex items-center gap-2 font-serif-display text-2xl text-[#14171F]">
            <Sparkles className="h-5 w-5 text-[#0D9488]" />
            Corrected & Elevated Sentences
          </h2>
          <p className="mt-0.5 text-xs text-[#616775]">
            Compare your original phrasing with clean grammatical fixes and polished native-level versions.
          </p>

          <div className="mt-4 space-y-4">
            {assessment.sentenceSuggestions.map((sug) => (
              <div
                key={sug.id}
                className="rounded-2xl border border-[#E8E4DC] bg-[#FAF8F5] p-4"
              >
                <div className="text-xs font-semibold text-[#616775]">Your phrasing</div>
                <p className="mt-1 text-sm text-[#525866] line-through decoration-[#E85D3F]/60">
                  {sug.original}
                </p>

                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <div className="rounded-xl border border-emerald-200 bg-white p-3">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">
                      Corrected
                    </div>
                    <p className="mt-1 text-sm font-medium text-[#14171F]">{sug.corrected}</p>
                  </div>
                  <div className="rounded-xl border border-indigo-200 bg-white p-3">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-700">
                        Elevated Version
                      </span>
                      <button
                        type="button"
                        onClick={() => speakSentence(sug.elevated)}
                        className="inline-flex items-center gap-1 rounded-lg bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-700 hover:bg-indigo-100"
                      >
                        <Volume2 className="h-3 w-3" />
                        Hear
                      </button>
                    </div>
                    <p className="mt-1 text-sm font-medium text-[#14171F]">{sug.elevated}</p>
                  </div>
                </div>

                <p className="mt-2.5 text-xs text-[#616775]">{sug.rationale}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="space-y-6 lg:col-span-5">
          {/* Vocabulary Upgrades */}
          <div className="rounded-3xl border border-[#E8E4DC] bg-white p-6 shadow-xs">
            <h2 className="flex items-center gap-2 font-serif-display text-2xl text-[#14171F]">
              <BookOpen className="h-5 w-5 text-[#D97706]" />
              Vocabulary Upgrades
            </h2>
            <div className="mt-4 space-y-3">
              {assessment.vocabularyUpgrades.map((v, i) => (
                <div key={i} className="rounded-2xl border border-[#E8E4DC] bg-[#FAF8F5] p-3.5">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="rounded-lg bg-white px-2 py-0.5 font-medium text-[#616775]">
                      Instead of “{v.originalWord}”
                    </span>
                    <ArrowRight className="h-3.5 w-3.5 text-[#8C92A0]" />
                    <div className="flex flex-wrap gap-1">
                      {v.upgradedOptions.map((opt) => (
                        <span
                          key={opt}
                          className="rounded-lg bg-[#14171F] px-2 py-0.5 font-semibold text-white"
                        >
                          {opt}
                        </span>
                      ))}
                    </div>
                  </div>
                  <p className="mt-2 text-xs text-[#525866]">{v.contextTip}</p>
                  {v.exampleSentence && (
                    <p className="mt-1.5 text-xs italic text-[#14171F]">
                      “{v.exampleSentence}”
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Practical Drills */}
          <div className="rounded-3xl border border-[#E8E4DC] bg-white p-6 shadow-xs">
            <h2 className="flex items-center gap-2 font-serif-display text-2xl text-[#14171F]">
              <Target className="h-5 w-5 text-[#4F46E5]" />
              Recommended Next Drills
            </h2>
            <div className="mt-4 space-y-3">
              {assessment.actionDrills.map((drill) => (
                <div
                  key={drill.id}
                  className="rounded-2xl border border-[#E8E4DC] bg-[#FAF8F5] p-3.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-[#14171F]">{drill.title}</span>
                    <span className="rounded-full bg-white px-2 py-0.5 font-mono-code text-[11px] font-semibold text-[#525866]">
                      {drill.durationLabel}
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#525866]">
                    {drill.instruction}
                  </p>
                  <button
                    type="button"
                    onClick={() => onPracticeTopic(drill.recommendedTopic)}
                    className="mt-2.5 inline-flex items-center gap-1.5 text-xs font-semibold text-[#E85D3F] hover:underline"
                  >
                    Practice this area in Studio
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
