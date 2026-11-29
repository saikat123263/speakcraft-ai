import React, { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Award,
  BarChart3,
  Clock,
  Flame,
  Layers,
  Trash2,
  TrendingUp,
} from 'lucide-react';
import { LANGUAGE_MAP } from '../data/languages';
import { TOPIC_CATEGORIES } from '../data/scenarios';
import { computeProgressSummary } from '../engine/storage';
import { DimensionScores, ErrorCategory, SessionRecord } from '../types/communication';

interface ProgressTrackerProps {
  sessions: SessionRecord[];
  onOpenReport: (sessionId: string) => void;
  onStartPractice: () => void;
  onClearDemo: () => void;
}

type TrendMetric = 'overall' | keyof DimensionScores;

const METRIC_OPTIONS: Array<{ id: TrendMetric; label: string; color: string }> = [
  { id: 'overall', label: 'Overall', color: '#E85D3F' },
  { id: 'fluency', label: 'Fluency', color: '#0D9488' },
  { id: 'confidence', label: 'Confidence', color: '#EA580C' },
  { id: 'grammar', label: 'Grammar', color: '#4F46E5' },
  { id: 'vocabulary', label: 'Vocabulary', color: '#D97706' },
  { id: 'pronunciation', label: 'Pronunciation', color: '#0284C7' },
  { id: 'clarity', label: 'Clarity', color: '#16A34A' },
];

const ERROR_LABELS: Record<ErrorCategory, string> = {
  grammar: 'Grammar Errors',
  word_usage: 'Word Usage & Collocations',
  hesitation: 'Hesitation & Fillers',
  unclear: 'Unclear / Hedging Phrases',
};

export const ProgressTracker: React.FC<ProgressTrackerProps> = ({
  sessions,
  onOpenReport,
  onStartPractice,
  onClearDemo,
}) => {
  const [selectedMetric, setSelectedMetric] = useState<TrendMetric>('overall');
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const ordered = useMemo(
    () =>
      [...sessions].sort(
        (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
      ),
    [sessions],
  );

  const summary = useMemo(() => computeProgressSummary(ordered), [ordered]);
  const hasDemoData = ordered.some((s) => s.isDemo);

  const activeColor =
    METRIC_OPTIONS.find((m) => m.id === selectedMetric)?.color ?? '#E85D3F';

  const seriesValues = ordered.map((s) =>
    selectedMetric === 'overall'
      ? s.assessment.overallScore
      : s.assessment.dimensions[selectedMetric],
  );

  // SVG Chart Geometry
  const width = 680;
  const height = 220;
  const padX = 34;
  const padY = 24;
  const usableW = width - padX * 2;
  const usableH = height - padY * 2;

  const coords = seriesValues.map((val, idx) => {
    const x =
      ordered.length <= 1
        ? padX + usableW / 2
        : padX + (idx / (ordered.length - 1)) * usableW;
    const clamped = Math.max(20, Math.min(100, val));
    const y = padY + ((100 - clamped) / 80) * usableH;
    return { x, y, val, session: ordered[idx] };
  });

  const linePath = coords
    .map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`)
    .join(' ');
  const areaPath =
    coords.length > 0
      ? `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${height - padY} L ${coords[0].x.toFixed(1)} ${height - padY} Z`
      : '';

  const totalErrors = Object.values(summary.errorCountsByCategory).reduce(
    (a, b) => a + b,
    0,
  );

  if (ordered.length === 0) {
    return (
      <div className="rounded-3xl border border-[#E8E4DC] bg-white p-10 text-center">
        <h2 className="font-serif-display text-3xl text-[#14171F]">
          Your Progress Timeline Awaits
        </h2>
        <p className="mx-auto mt-2 max-w-md text-sm text-[#616775]">
          Complete your first conversation in the Practice Studio to start tracking score growth, recurring error patterns, and speed.
        </p>
        <button
          type="button"
          onClick={onStartPractice}
          className="mt-5 rounded-2xl bg-[#14171F] px-5 py-2.5 text-sm font-semibold text-white"
        >
          Launch Practice Studio
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {hasDemoData && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50/80 px-4 py-3 text-xs text-amber-950">
          <span>
            <strong>Starter Journey Loaded:</strong> 5 sample baseline sessions are shown so you can explore trends immediately. New conversations append automatically.
          </span>
          <button
            type="button"
            onClick={onClearDemo}
            className="inline-flex items-center gap-1.5 rounded-xl border border-amber-300 bg-white px-3 py-1.5 font-semibold text-amber-900 hover:bg-amber-100"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Clear Sample Data
          </button>
        </div>
      )}

      {/* KPI Row */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-3xl border border-[#E8E4DC] bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between text-xs font-semibold text-[#616775]">
            <span>Latest Score</span>
            <Award className="h-4 w-4 text-[#E85D3F]" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="font-mono-code text-3xl font-bold text-[#14171F]">
              {summary.latestScore}
            </span>
            <span className="text-xs text-[#616775]">/ 100</span>
            {summary.scoreDelta !== 0 && (
              <span
                className={`ml-auto rounded-full px-2 py-0.5 font-mono-code text-xs font-semibold ${
                  summary.scoreDelta > 0
                    ? 'bg-emerald-50 text-emerald-700'
                    : 'bg-rose-50 text-rose-700'
                }`}
              >
                {summary.scoreDelta > 0 ? `+${summary.scoreDelta}` : summary.scoreDelta} pts
              </span>
            )}
          </div>
        </div>

        <div className="rounded-3xl border border-[#E8E4DC] bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between text-xs font-semibold text-[#616775]">
            <span>Total Practice</span>
            <Clock className="h-4 w-4 text-[#0D9488]" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="font-mono-code text-3xl font-bold text-[#14171F]">
              {summary.totalSessions}
            </span>
            <span className="text-xs text-[#616775]">
              sessions · {summary.totalMinutes} min
            </span>
          </div>
        </div>

        <div className="rounded-3xl border border-[#E8E4DC] bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between text-xs font-semibold text-[#616775]">
            <span>Strongest Skill</span>
            <TrendingUp className="h-4 w-4 text-[#4F46E5]" />
          </div>
          <div className="mt-2">
            <div className="text-lg font-bold capitalize text-[#14171F]">
              {summary.strongestDimension}
            </div>
            <div className="text-xs text-[#616775]">
              Avg {summary.dimensionAverages[summary.strongestDimension]}/100 · Growth focus:{' '}
              <span className="font-semibold capitalize text-[#E85D3F]">
                {summary.weakestDimension}
              </span>
            </div>
          </div>
        </div>

        <div className="rounded-3xl border border-[#E8E4DC] bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between text-xs font-semibold text-[#616775]">
            <span>Pace & Languages</span>
            <Flame className="h-4 w-4 text-[#D97706]" />
          </div>
          <div className="mt-2">
            <div className="font-mono-code text-2xl font-bold text-[#14171F]">
              {summary.averageWpm} WPM
            </div>
            <div className="text-xs text-[#616775]">
              {summary.languagesPracticed.length} language
              {summary.languagesPracticed.length === 1 ? '' : 's'} practiced
            </div>
          </div>
        </div>
      </div>

      {/* Trajectory Line Chart + Weakness Breakdown */}
      <div className="grid gap-6 lg:grid-cols-12">
        <section className="rounded-3xl border border-[#E8E4DC] bg-white p-6 shadow-xs lg:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-serif-display text-2xl text-[#14171F]">
                Score Trajectory Over Time
              </h2>
              <p className="text-xs text-[#616775]">
                Track improvement across sessions or filter by any individual communication dimension.
              </p>
            </div>
          </div>

          <div className="mt-3 flex flex-wrap gap-1.5">
            {METRIC_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setSelectedMetric(opt.id)}
                className={`rounded-xl px-3 py-1 text-xs font-semibold transition ${
                  selectedMetric === opt.id
                    ? 'bg-[#14171F] text-white'
                    : 'bg-[#FAF8F5] text-[#525866] hover:bg-[#F3F0EA]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className="mt-4 overflow-x-auto">
            <svg viewBox={`0 0 ${width} ${height}`} className="w-full min-w-[460px]">
              {[40, 60, 80, 100].map((tick) => {
                const y = padY + ((100 - tick) / 80) * usableH;
                return (
                  <g key={tick}>
                    <line
                      x1={padX}
                      y1={y}
                      x2={width - padX}
                      y2={y}
                      stroke="#EFECE6"
                      strokeDasharray="4 4"
                    />
                    <text
                      x={6}
                      y={y + 4}
                      className="fill-[#8C92A0] font-mono-code text-[10px]"
                    >
                      {tick}
                    </text>
                  </g>
                );
              })}

              {coords.length >= 2 && (
                <>
                  <path d={areaPath} fill={activeColor} fillOpacity="0.1" />
                  <path
                    d={linePath}
                    fill="none"
                    stroke={activeColor}
                    strokeWidth="3"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </>
              )}

              {coords.map((pt, idx) => {
                const isHovered = hoveredIdx === idx;
                return (
                  <g
                    key={pt.session.id}
                    className="cursor-pointer"
                    onMouseEnter={() => setHoveredIdx(idx)}
                    onMouseLeave={() => setHoveredIdx(null)}
                    onClick={() => onOpenReport(pt.session.id)}
                  >
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r={isHovered ? 7 : 5}
                      fill="#FFFFFF"
                      stroke={activeColor}
                      strokeWidth="3"
                    />
                    <text
                      x={pt.x}
                      y={height - 5}
                      textAnchor="middle"
                      className="fill-[#616775] font-mono-code text-[10px]"
                    >
                      #{idx + 1}
                    </text>
                    {isHovered && (
                      <g>
                        <rect
                          x={Math.min(width - 135, Math.max(8, pt.x - 62))}
                          y={Math.max(4, pt.y - 38)}
                          width="124"
                          height="28"
                          rx="8"
                          fill="#14171F"
                        />
                        <text
                          x={Math.min(width - 73, Math.max(70, pt.x))}
                          y={Math.max(22, pt.y - 20)}
                          textAnchor="middle"
                          className="fill-white font-mono-code text-[11px] font-semibold"
                        >
                          Score {pt.val}/100
                        </text>
                      </g>
                    )}
                  </g>
                );
              })}
            </svg>
          </div>
        </section>

        {/* Recurring Weaknesses & Error Distribution */}
        <section className="rounded-3xl border border-[#E8E4DC] bg-white p-6 shadow-xs lg:col-span-4">
          <h2 className="flex items-center gap-2 font-serif-display text-2xl text-[#14171F]">
            <BarChart3 className="h-5 w-5 text-[#E85D3F]" />
            Weakness Breakdown
          </h2>
          <p className="mt-0.5 text-xs text-[#616775]">
            Cumulative errors detected across all recorded sessions.
          </p>

          <div className="mt-5 space-y-4">
            {(Object.keys(ERROR_LABELS) as ErrorCategory[]).map((cat) => {
              const count = summary.errorCountsByCategory[cat];
              const pct = totalErrors > 0 ? Math.round((count / totalErrors) * 100) : 0;
              return (
                <div key={cat}>
                  <div className="mb-1 flex items-center justify-between text-xs font-semibold">
                    <span className="text-[#14171F]">{ERROR_LABELS[cat]}</span>
                    <span className="font-mono-code text-[#525866]">
                      {count} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2.5 overflow-hidden rounded-full bg-[#F3F0EA]">
                    <div
                      className="h-full rounded-full bg-[#14171F]"
                      style={{ width: `${Math.max(pct, count > 0 ? 8 : 0)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-6 rounded-2xl bg-[#FAF8F5] p-4">
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#616775]">
              Next Growth Lever
            </div>
            <p className="mt-1 text-xs leading-relaxed text-[#14171F]">
              Your lowest average dimension is{' '}
              <strong className="capitalize text-[#E85D3F]">
                {summary.weakestDimension} ({summary.dimensionAverages[summary.weakestDimension]}/100)
              </strong>
              . Focusing your next session here raises your overall score fastest.
            </p>
          </div>
        </section>
      </div>

      {/* Session Archive Table */}
      <section className="rounded-3xl border border-[#E8E4DC] bg-white p-6 shadow-xs">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="flex items-center gap-2 font-serif-display text-2xl text-[#14171F]">
              <Layers className="h-5 w-5 text-[#0D9488]" />
              Session History
            </h2>
            <p className="text-xs text-[#616775]">
              Click any session to review its full 6-dimension scorecard and error analysis.
            </p>
          </div>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[#E8E4DC] text-[11px] font-bold uppercase tracking-wider text-[#616775]">
                <th className="py-3 pr-4">Date</th>
                <th className="py-3 pr-4">Scenario & Topic</th>
                <th className="py-3 pr-4">Language</th>
                <th className="py-3 pr-4">Coach</th>
                <th className="py-3 pr-4">Score</th>
                <th className="py-3 pr-4">Issues</th>
                <th className="py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F3F0EA]">
              {[...ordered].reverse().map((s) => {
                const topicLabel =
                  TOPIC_CATEGORIES.find((t) => t.id === s.topic)?.shortLabel ?? s.topic;
                return (
                  <tr key={s.id} className="hover:bg-[#FAF8F5]">
                    <td className="py-3 pr-4 font-mono-code text-xs text-[#525866]">
                      {new Date(s.createdAt).toLocaleDateString()}
                    </td>
                    <td className="py-3 pr-4">
                      <div className="font-semibold text-[#14171F]">{s.scenarioTitle}</div>
                      <div className="text-xs text-[#616775]">{topicLabel}</div>
                    </td>
                    <td className="py-3 pr-4 text-xs font-semibold text-[#14171F]">
                      {LANGUAGE_MAP[s.language]?.name ?? s.language}
                    </td>
                    <td className="py-3 pr-4 text-xs text-[#525866]">{s.characterName}</td>
                    <td className="py-3 pr-4">
                      <span className="rounded-lg bg-[#14171F] px-2.5 py-1 font-mono-code text-xs font-semibold text-white">
                        {s.assessment.overallScore}
                      </span>
                    </td>
                    <td className="py-3 pr-4 font-mono-code text-xs text-[#525866]">
                      {s.assessment.errors.length}
                    </td>
                    <td className="py-3 text-right">
                      <button
                        type="button"
                        onClick={() => onOpenReport(s.id)}
                        className="inline-flex items-center gap-1 rounded-xl border border-[#E8E4DC] bg-white px-3 py-1.5 text-xs font-semibold text-[#14171F] hover:bg-[#F3F0EA]"
                      >
                        Report
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
