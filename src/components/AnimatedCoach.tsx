import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Volume2, VolumeX, Sparkles, Mic } from 'lucide-react';
import { AICharacter, CharacterExpression } from '../types/communication';
import { VisemeFrame } from '../engine/speechService';

interface AnimatedCoachProps {
  character: AICharacter;
  expression: CharacterExpression;
  isSpeaking: boolean;
  isListening: boolean;
  isThinking: boolean;
  viseme: VisemeFrame;
  audioLevel?: number; // 0..1 when mic is active
  muted?: boolean;
  onToggleMute?: () => void;
  onReplayLast?: () => void;
  canReplay?: boolean;
  compact?: boolean;
}

const EXPRESSION_META: Record<
  CharacterExpression,
  {
    label: string;
    eyebrowLift: number;
    eyebrowTilt: number;
    smile: number;
    headTilt: number;
    gazeX: number;
    gazeY: number;
    badgeTone: string;
  }
> = {
  neutral: {
    label: 'Attentive & Ready',
    eyebrowLift: 0,
    eyebrowTilt: 0,
    smile: 0.44,
    headTilt: 0,
    gazeX: 0,
    gazeY: 0,
    badgeTone: 'bg-white/12 text-white border-white/20',
  },
  listening: {
    label: 'Actively Listening',
    eyebrowLift: 2.2,
    eyebrowTilt: -1.5,
    smile: 0.42,
    headTilt: 2.8,
    gazeX: 0,
    gazeY: 0.4,
    badgeTone: 'bg-emerald-500/20 text-emerald-100 border-emerald-300/35',
  },
  encouraging: {
    label: 'Warm & Encouraging',
    eyebrowLift: 2.6,
    eyebrowTilt: -2,
    smile: 0.78,
    headTilt: -2.5,
    gazeX: 0,
    gazeY: 0,
    badgeTone: 'bg-amber-400/20 text-amber-100 border-amber-300/35',
  },
  thinking: {
    label: 'Formulating Response',
    eyebrowLift: 1.5,
    eyebrowTilt: 3.5,
    smile: 0.08,
    headTilt: -4.2,
    gazeX: 3.4,
    gazeY: -2.4,
    badgeTone: 'bg-indigo-400/20 text-indigo-100 border-indigo-300/35',
  },
  impressed: {
    label: 'Impressed',
    eyebrowLift: 4.5,
    eyebrowTilt: -3,
    smile: 0.88,
    headTilt: 3.2,
    gazeX: 0,
    gazeY: -0.5,
    badgeTone: 'bg-teal-400/20 text-teal-100 border-teal-300/35',
  },
  curious: {
    label: 'Curious Follow-Up',
    eyebrowLift: 3.6,
    eyebrowTilt: 4.2,
    smile: 0.46,
    headTilt: 5.0,
    gazeX: -1.2,
    gazeY: -0.5,
    badgeTone: 'bg-orange-400/20 text-orange-100 border-orange-300/35',
  },
  emphatic: {
    label: 'Coaching Point',
    eyebrowLift: 2.8,
    eyebrowTilt: 1.2,
    smile: 0.4,
    headTilt: -1.5,
    gazeX: 0,
    gazeY: 0,
    badgeTone: 'bg-rose-400/20 text-rose-100 border-rose-300/35',
  },
};

function lerp(current: number, target: number, alpha: number): number {
  return current + (target - current) * alpha;
}

export const AnimatedCoach: React.FC<AnimatedCoachProps> = ({
  character,
  expression,
  isSpeaking,
  isListening,
  isThinking,
  viseme,
  audioLevel = 0,
  muted = false,
  onToggleMute,
  onReplayLast,
  canReplay = false,
  compact = false,
}) => {
  const effectiveExpression: CharacterExpression = isThinking
    ? 'thinking'
    : isListening
      ? 'listening'
      : expression;

  const targetMeta = EXPRESSION_META[effectiveExpression];

  const [anim, setAnim] = useState({
    breath: 0,
    swayX: 0,
    blink: 0,
    headTilt: 0,
    nodY: 0,
    eyebrowLift: 0,
    eyebrowTilt: 0,
    smile: 0.3,
    gazeX: 0,
    gazeY: 0,
    mouthOpen: 0,
    mouthWidth: 0.52,
    mouthRound: 0.12,
  });

  const targetRef = useRef({
    targetMeta,
    isSpeaking,
    isListening,
    viseme,
  });
  targetRef.current = { targetMeta, isSpeaking, isListening, viseme };

  const stateRef = useRef({
    breath: 0,
    swayX: 0,
    blink: 0,
    nextBlinkAt: 1800,
    blinkProgress: -1,
    nextNodAt: 2200,
    nodProgress: -1,
    headTilt: 0,
    nodY: 0,
    eyebrowLift: 0,
    eyebrowTilt: 0,
    smile: 0.3,
    gazeX: 0,
    gazeY: 0,
    saccadeX: 0,
    saccadeY: 0,
    nextSaccadeAt: 1400,
    mouthOpen: 0,
    mouthWidth: 0.52,
    mouthRound: 0.12,
  });

  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();

    const step = (now: number) => {
      const dt = Math.min(50, now - lastTime);
      lastTime = now;
      const s = stateRef.current;
      const { targetMeta: meta, isSpeaking: speaking, isListening: listening, viseme: v } = targetRef.current;

      // Natural breathing & idle sway
      const t = now * 0.001;
      s.breath = Math.sin(t * 1.55) * 2.2;
      s.swayX = Math.sin(t * 0.72) * 1.8;

      // Natural blinking
      if (s.blinkProgress < 0 && now >= s.nextBlinkAt) {
        s.blinkProgress = 0;
        const doubleBlink = Math.random() < 0.18;
        s.nextBlinkAt = now + (doubleBlink ? 280 : 2400 + Math.random() * 2800);
      }
      if (s.blinkProgress >= 0) {
        s.blinkProgress += dt / 155;
        if (s.blinkProgress >= 1) {
          s.blink = 0;
          s.blinkProgress = -1;
        } else {
          s.blink = Math.sin(s.blinkProgress * Math.PI);
        }
      }

      // Active listening / encouraging micro-nods
      if (s.nodProgress < 0 && (listening || speaking) && now >= s.nextNodAt) {
        s.nodProgress = 0;
        s.nextNodAt = now + (listening ? 2100 + Math.random() * 1400 : 3200 + Math.random() * 2200);
      }
      if (s.nodProgress >= 0) {
        s.nodProgress += dt / 580;
        if (s.nodProgress >= 1) {
          s.nodY = 0;
          s.nodProgress = -1;
        } else {
          s.nodY = Math.sin(s.nodProgress * Math.PI * 2) * 2.6;
        }
      } else {
        s.nodY = lerp(s.nodY, 0, 0.12);
      }

      // Subtle iris micro-saccades
      if (now >= s.nextSaccadeAt) {
        s.saccadeX = (Math.random() - 0.5) * 1.1;
        s.saccadeY = (Math.random() - 0.5) * 0.7;
        s.nextSaccadeAt = now + 1100 + Math.random() * 1900;
      }

      const alpha = 0.14;
      s.headTilt = lerp(s.headTilt, meta.headTilt + Math.sin(t * 0.85) * 0.8, 0.08);
      s.eyebrowLift = lerp(s.eyebrowLift, meta.eyebrowLift, alpha);
      s.eyebrowTilt = lerp(s.eyebrowTilt, meta.eyebrowTilt, alpha);
      s.smile = lerp(s.smile, meta.smile, alpha);
      s.gazeX = lerp(s.gazeX, meta.gazeX + s.saccadeX, 0.12);
      s.gazeY = lerp(s.gazeY, meta.gazeY + s.saccadeY, 0.12);

      const targetOpen = speaking ? v.openness : 0;
      const targetWidth = speaking ? v.width : 0.5 + meta.smile * 0.12;
      const targetRound = speaking ? v.roundness : 0.1;

      s.mouthOpen = lerp(s.mouthOpen, targetOpen, 0.36);
      s.mouthWidth = lerp(s.mouthWidth, targetWidth, 0.28);
      s.mouthRound = lerp(s.mouthRound, targetRound, 0.28);

      setAnim({
        breath: s.breath,
        swayX: s.swayX,
        blink: s.blink,
        headTilt: s.headTilt,
        nodY: s.nodY,
        eyebrowLift: s.eyebrowLift,
        eyebrowTilt: s.eyebrowTilt,
        smile: s.smile,
        gazeX: s.gazeX,
        gazeY: s.gazeY,
        mouthOpen: s.mouthOpen,
        mouthWidth: s.mouthWidth,
        mouthRound: s.mouthRound,
      });

      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const { visual } = character;

  // Derived SVG geometry for expressive mouth
  const mouthHalfW = 14 + anim.mouthWidth * 11 - anim.mouthRound * 6;
  const mouthOpenPx = anim.mouthOpen * 15;
  const smileLift = (anim.smile - 0.25) * 7.5;
  const mouthCenterY = 171 + anim.nodY * 0.4;

  const upperLipPath = `M ${160 - mouthHalfW} ${mouthCenterY - smileLift * 0.4} Q ${160 - mouthHalfW * 0.35} ${mouthCenterY - 4 - anim.mouthOpen * 2} 160 ${mouthCenterY - 2.5 - anim.mouthOpen * 1.5} Q ${160 + mouthHalfW * 0.35} ${mouthCenterY - 4 - anim.mouthOpen * 2} ${160 + mouthHalfW} ${mouthCenterY - smileLift * 0.4}`;
  const lowerLipPath = `M ${160 - mouthHalfW} ${mouthCenterY - smileLift * 0.4} Q 160 ${mouthCenterY + 5 + mouthOpenPx * 1.15 + smileLift * 0.4} ${160 + mouthHalfW} ${mouthCenterY - smileLift * 0.4}`;
  const mouthCavityPath = `${upperLipPath} Q 160 ${mouthCenterY + 4 + mouthOpenPx * 1.05 + smileLift * 0.35} ${160 - mouthHalfW} ${mouthCenterY - smileLift * 0.4} Z`;

  const eyeOpenScale = Math.max(0.06, 1 - anim.blink);

  const waveformBars = useMemo(() => [0.4, 0.75, 1, 0.65, 0.88, 0.5, 0.72], []);

  return (
    <div
      className={`relative flex flex-col justify-between overflow-hidden rounded-3xl border border-black/10 shadow-[0_20px_55px_-20px_rgba(20,23,31,0.35)] ${
        compact ? 'h-[310px]' : 'min-h-[400px] lg:min-h-[460px]'
      }`}
      style={{
        background: `radial-gradient(circle at 50% 24%, ${visual.backdropStart} 0%, ${visual.backdropEnd} 100%)`,
      }}
    >
      {/* Subtle studio bokeh & rim glow */}
      <div
        className="pointer-events-none absolute -top-24 left-1/2 h-72 w-72 -translate-x-1/2 rounded-full blur-3xl transition-opacity duration-500"
        style={{
          backgroundColor: visual.glowColor,
          opacity: isSpeaking ? 0.3 : isListening ? 0.24 : 0.14,
        }}
      />
      <div
        className="pointer-events-none absolute inset-0 opacity-20"
        style={{
          backgroundImage:
            'radial-gradient(rgba(255,255,255,0.12) 1px, transparent 1px)',
          backgroundSize: '22px 22px',
        }}
      />

      {/* Top HUD bar */}
      <div className="relative z-10 flex items-center justify-between px-4 pt-4 sm:px-5">
        <div
          className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-medium backdrop-blur-md transition-all ${targetMeta.badgeTone}`}
        >
          <span
            className={`h-2 w-2 rounded-full ${
              isSpeaking
                ? 'bg-[#E85D3F] animate-ping'
                : isListening
                  ? 'bg-emerald-400 animate-pulse'
                  : isThinking
                    ? 'bg-indigo-300 animate-pulse'
                    : 'bg-white/75'
            }`}
          />
          <span>{isSpeaking ? 'Speaking' : targetMeta.label}</span>
        </div>

        <div className="flex items-center gap-2">
          {canReplay && onReplayLast && (
            <button
              type="button"
              onClick={onReplayLast}
              className="rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-medium text-white/90 backdrop-blur-md transition hover:bg-white/20"
              title="Replay coach voice"
            >
              Replay voice
            </button>
          )}
          {onToggleMute && (
            <button
              type="button"
              onClick={onToggleMute}
              className="flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-white/10 text-white/90 backdrop-blur-md transition hover:bg-white/20"
              aria-label={muted ? 'Unmute AI coach voice' : 'Mute AI coach voice'}
              title={muted ? 'Unmute AI voice' : 'Mute AI voice'}
            >
              {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            </button>
          )}
        </div>
      </div>

      {/* Animated SVG Human Stage */}
      <div className="relative z-0 flex min-h-0 flex-1 w-full items-end justify-center pt-1">
        <svg
          viewBox="0 0 320 310"
          className={`h-full w-full ${compact ? 'max-h-[205px]' : 'max-h-[360px]'} select-none`}
          role="img"
          aria-label={`Animated AI Coach ${character.name}`}
        >
          <defs>
            <linearGradient id={`skin-${character.id}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={visual.skinBase} />
              <stop offset="100%" stopColor={visual.skinShadow} />
            </linearGradient>
            <linearGradient id={`outfit-${character.id}`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor={visual.outfitPrimary} />
              <stop offset="100%" stopColor="#0F172A" />
            </linearGradient>
            <radialGradient id={`cheek-${character.id}`} cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#E86A58" stopOpacity="0.24" />
              <stop offset="100%" stopColor="#E86A58" stopOpacity="0" />
            </radialGradient>
            <clipPath id={`clip-left-eye-${character.id}`}>
              <ellipse cx="137" cy="126" rx="11" ry={6.5 * eyeOpenScale} />
            </clipPath>
            <clipPath id={`clip-right-eye-${character.id}`}>
              <ellipse cx="183" cy="126" rx="11" ry={6.5 * eyeOpenScale} />
            </clipPath>
          </defs>

          {/* Subtle speaking energy halo behind shoulders */}
          {(isSpeaking || isListening) && (
            <circle
              cx="160"
              cy="155"
              r={isSpeaking ? 116 + anim.mouthOpen * 10 : 112 + audioLevel * 14}
              fill="none"
              stroke={isListening ? '#34D399' : visual.glowColor}
              strokeOpacity={isSpeaking ? 0.25 + anim.mouthOpen * 0.25 : 0.22 + audioLevel * 0.3}
              strokeWidth="1.5"
            />
          )}

          {/* Torso & Breathing Motion */}
          <g transform={`translate(${anim.swayX * 0.45}, ${anim.breath})`}>
            {/* Back hair layer for long hair */}
            {visual.hairStyle === 'waves' && (
              <path
                d="M 103 115 C 94 165, 92 222, 108 248 L 212 248 C 228 222, 226 165, 217 115 Z"
                fill={visual.hairColor}
              />
            )}

            {/* Shoulders & Outfit */}
            <path
              d="M 52 310 C 56 244, 92 220, 128 214 L 192 214 C 228 220, 264 244, 268 310 Z"
              fill={`url(#outfit-${character.id})`}
            />

            {/* Neck */}
            <path
              d="M 140 185 L 140 225 Q 160 237 180 225 L 180 185 Z"
              fill={visual.skinShadow}
            />
            <path
              d="M 143 185 L 143 220 Q 160 231 177 220 L 177 185 Z"
              fill={visual.skinBase}
              opacity="0.72"
            />

            {/* Outfit details */}
            {visual.outfitStyle === 'blazer' && (
              <g>
                <path d="M 134 214 L 160 264 L 186 214 Z" fill={visual.outfitSecondary} />
                <path d="M 122 215 L 148 274 L 136 278 L 106 232 Z" fill="#0F172A" opacity="0.55" />
                <path d="M 198 215 L 172 274 L 184 278 L 214 232 Z" fill="#0F172A" opacity="0.55" />
              </g>
            )}
            {visual.outfitStyle === 'turtleneck' && (
              <path
                d="M 132 208 Q 160 218 188 208 L 190 232 Q 160 242 130 232 Z"
                fill={visual.outfitPrimary}
                stroke={visual.outfitSecondary}
                strokeOpacity="0.22"
                strokeWidth="1.5"
              />
            )}
            {visual.outfitStyle === 'sweater' && (
              <path
                d="M 126 214 Q 160 244 194 214 Q 160 236 126 214 Z"
                fill="none"
                stroke={visual.outfitSecondary}
                strokeWidth="6"
                strokeLinecap="round"
                opacity="0.9"
              />
            )}
            {visual.outfitStyle === 'collared_glasses' && (
              <g>
                <path d="M 137 214 L 160 248 L 183 214 Z" fill={visual.outfitSecondary} />
                <path d="M 137 214 L 152 232 L 160 223 L 168 232 L 183 214" fill="none" stroke="#CBD5E1" strokeWidth="1.5" />
              </g>
            )}
          </g>

          {/* Head & Expressive Face Group */}
          <g
            transform={`translate(${anim.swayX}, ${anim.breath * 0.65 + anim.nodY}) rotate(${anim.headTilt}, 160, 175)`}
          >
            {/* Sleek back bun */}
            {visual.hairStyle === 'bun_sleek' && (
              <circle cx="160" cy="63" r="24" fill={visual.hairColor} />
            )}

            {/* Ears */}
            <ellipse cx="106" cy="134" rx="8.5" ry="15" fill={visual.skinShadow} />
            <ellipse cx="214" cy="134" rx="8.5" ry="15" fill={visual.skinShadow} />
            {visual.earrings && (
              <g>
                <circle cx="105" cy="149" r="3.4" fill="#FDE68A" />
                <circle cx="215" cy="149" r="3.4" fill="#FDE68A" />
              </g>
            )}

            {/* Face Contour */}
            <path
              d="M 108 118 C 108 76, 212 76, 212 118 C 212 156, 198 192, 160 198 C 122 192, 108 156, 108 118 Z"
              fill={`url(#skin-${character.id})`}
            />

            {/* Cheek warmth */}
            <ellipse cx="127" cy="148" rx="14" ry="8" fill={`url(#cheek-${character.id})`} />
            <ellipse cx="193" cy="148" rx="14" ry="8" fill={`url(#cheek-${character.id})`} />

            {/* Eyebrows */}
            <g transform={`translate(0, ${-anim.eyebrowLift})`}>
              <path
                d={`M 124 ${111 + anim.eyebrowTilt * 0.4} Q 137 ${106 - anim.eyebrowTilt * 0.25} 149 ${110}`}
                fill="none"
                stroke={visual.hairColor}
                strokeWidth="3.3"
                strokeLinecap="round"
              />
              <path
                d={`M 171 ${110} Q 183 ${106 + anim.eyebrowTilt * 0.25} 196 ${111 - anim.eyebrowTilt * 0.4}`}
                fill="none"
                stroke={visual.hairColor}
                strokeWidth="3.3"
                strokeLinecap="round"
              />
            </g>

            {/* Eyes */}
            <g>
              {/* Left Eye Sclera & Iris */}
              <ellipse cx="137" cy="126" rx="11" ry={6.5 * eyeOpenScale} fill="#FAFAFA" />
              <g clipPath={`url(#clip-left-eye-${character.id})`}>
                <circle cx={137 + anim.gazeX} cy={126 + anim.gazeY} r="5.6" fill={visual.eyeColor} />
                <circle cx={137 + anim.gazeX} cy={126 + anim.gazeY} r="2.7" fill="#0F172A" />
                <circle cx={139 + anim.gazeX * 0.8} cy={124 + anim.gazeY * 0.8} r="1.4" fill="#FFFFFF" />
              </g>
              <path
                d={`M 125 126 Q 137 ${126 - 7 * eyeOpenScale} 149 126`}
                fill="none"
                stroke="#1E293B"
                strokeWidth="1.9"
                strokeLinecap="round"
              />

              {/* Right Eye Sclera & Iris */}
              <ellipse cx="183" cy="126" rx="11" ry={6.5 * eyeOpenScale} fill="#FAFAFA" />
              <g clipPath={`url(#clip-right-eye-${character.id})`}>
                <circle cx={183 + anim.gazeX} cy={126 + anim.gazeY} r="5.6" fill={visual.eyeColor} />
                <circle cx={183 + anim.gazeX} cy={126 + anim.gazeY} r="2.7" fill="#0F172A" />
                <circle cx={185 + anim.gazeX * 0.8} cy={124 + anim.gazeY * 0.8} r="1.4" fill="#FFFFFF" />
              </g>
              <path
                d={`M 171 126 Q 183 ${126 - 7 * eyeOpenScale} 195 126`}
                fill="none"
                stroke="#1E293B"
                strokeWidth="1.9"
                strokeLinecap="round"
              />
            </g>

            {/* Glasses (if applicable) */}
            {visual.hasGlasses && (
              <g opacity="0.92">
                <rect x="120" y="116" width="34" height="21" rx="7" fill="rgba(255,255,255,0.06)" stroke="#CBD5E1" strokeWidth="2.1" />
                <rect x="166" y="116" width="34" height="21" rx="7" fill="rgba(255,255,255,0.06)" stroke="#CBD5E1" strokeWidth="2.1" />
                <path d="M 154 125 Q 160 123 166 125" fill="none" stroke="#CBD5E1" strokeWidth="2" />
              </g>
            )}

            {/* Nose */}
            <path
              d="M 160 127 Q 163 144 157 151 Q 161 154 166 151"
              fill="none"
              stroke={visual.skinShadow}
              strokeWidth="2.2"
              strokeLinecap="round"
            />

            {/* Expressive Animated Mouth & Visemes */}
            <g>
              {anim.mouthOpen > 0.08 && (
                <g>
                  <path d={mouthCavityPath} fill="#5C1D24" />
                  {/* Upper teeth hint */}
                  <path
                    d={`M ${160 - mouthHalfW * 0.65} ${mouthCenterY - 1} Q 160 ${mouthCenterY + 2} ${160 + mouthHalfW * 0.65} ${mouthCenterY - 1} L ${160 + mouthHalfW * 0.55} ${mouthCenterY + Math.min(4.2, mouthOpenPx * 0.38)} L ${160 - mouthHalfW * 0.55} ${mouthCenterY + Math.min(4.2, mouthOpenPx * 0.38)} Z`}
                    fill="#F8FAFC"
                    opacity="0.92"
                  />
                  {/* Tongue subtle hint when wide open */}
                  {anim.mouthOpen > 0.35 && (
                    <ellipse
                      cx="160"
                      cy={mouthCenterY + 3 + mouthOpenPx * 0.62}
                      rx={mouthHalfW * 0.46}
                      ry={Math.min(5, mouthOpenPx * 0.32)}
                      fill="#CE6D72"
                    />
                  )}
                </g>
              )}
              <path
                d={upperLipPath}
                fill="none"
                stroke={visual.lipColor}
                strokeWidth="2.4"
                strokeLinecap="round"
              />
              <path
                d={lowerLipPath}
                fill="none"
                stroke={visual.lipColor}
                strokeWidth={2.2 + anim.mouthOpen * 0.6}
                strokeLinecap="round"
              />
            </g>

            {/* Hair Front / Styling */}
            {visual.hairStyle === 'bun_sleek' && (
              <path
                d="M 106 118 C 106 72, 214 72, 214 118 C 204 94, 178 86, 160 92 C 142 86, 116 94, 106 118 Z"
                fill={visual.hairColor}
              />
            )}
            {visual.hairStyle === 'textured_crop' && (
              <path
                d="M 106 115 C 103 70, 217 68, 214 115 C 206 94, 186 85, 160 85 C 134 85, 114 94, 106 115 Z"
                fill={visual.hairColor}
              />
            )}
            {visual.hairStyle === 'waves' && (
              <path
                d="M 104 128 C 102 68, 218 68, 216 128 C 208 98, 184 85, 165 89 C 144 93, 118 96, 104 128 Z"
                fill={visual.hairColor}
              />
            )}
            {visual.hairStyle === 'short_part' && (
              <path
                d="M 106 116 C 106 70, 214 70, 214 116 C 204 94, 182 88, 168 88 C 154 96, 128 89, 106 116 Z"
                fill={visual.hairColor}
              />
            )}

            {/* Subtle hair highlight */}
            <path
              d="M 128 85 Q 160 76 192 86"
              fill="none"
              stroke={visual.hairHighlight}
              strokeWidth="3"
              strokeLinecap="round"
              opacity="0.55"
            />
          </g>
        </svg>
      </div>

      {/* Bottom Persona Identity & Audio Meter */}
      <div className="relative z-10 flex items-end justify-between gap-3 border-t border-white/10 bg-black/35 px-4 py-3 backdrop-blur-md sm:px-5">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-base font-semibold tracking-tight text-white">
              {character.name}
            </h3>
            <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2 py-0.5 text-[11px] font-medium text-white/80">
              <Sparkles className="h-3 w-3 text-[#E85D3F]" />
              AI Coach
            </span>
          </div>
          <p className="text-xs text-white/70">{character.role}</p>
        </div>

        {/* Live Voice Equalizer */}
        <div className="flex items-center gap-2">
          {isListening && (
            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-300">
              <Mic className="h-3.5 w-3.5" />
              Mic Live
            </span>
          )}
          <div className="flex h-6 items-end gap-1" aria-hidden="true">
            {waveformBars.map((scale, i) => {
              const dynamicH = isSpeaking
                ? Math.max(22, Math.min(100, (0.28 + anim.mouthOpen * 0.72) * scale * 100))
                : isListening
                  ? Math.max(18, Math.min(100, (0.24 + audioLevel * 0.85) * scale * 100))
                  : 18;
              return (
                <span
                  key={i}
                  className="w-1 rounded-full transition-all duration-75"
                  style={{
                    height: `${dynamicH}%`,
                    backgroundColor: isListening
                      ? '#34D399'
                      : isSpeaking
                        ? visual.glowColor
                        : 'rgba(255,255,255,0.28)',
                  }}
                />
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
