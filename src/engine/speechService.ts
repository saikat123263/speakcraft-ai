import { LanguageCode } from '../types/communication';

export interface VisemeFrame {
  openness: number; // 0..1
  width: number; // 0..1 (0.5 neutral, >0.5 wide ee/smile, <0.5 narrow oo)
  roundness: number; // 0..1
}

export interface SpeechSpeakOptions {
  text: string;
  language: LanguageCode;
  pitch?: number;
  rate?: number;
  preferredVoiceUri?: string;
  accentPreference?: 'female' | 'male';
  onStart?: () => void;
  onViseme?: (frame: VisemeFrame) => void;
  onEnd?: () => void;
}

export interface VoiceOption {
  uri: string;
  name: string;
  lang: string;
  localService: boolean;
}

export interface RecognitionSessionCallbacks {
  onInterim: (text: string) => void;
  onFinal: (text: string, confidence: number) => void;
  onError: (reason: string) => void;
  onEnd: () => void;
}

interface SpeechRecognitionAlternativeLike {
  transcript: string;
  confidence: number;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  length: number;
  [index: number]: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: SpeechRecognitionResultLike;
  };
}

interface SpeechRecognitionInstanceLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionInstanceLike;

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return win.SpeechRecognition || win.webkitSpeechRecognition || null;
}

export function isSpeechRecognitionSupported(): boolean {
  return getSpeechRecognitionCtor() !== null;
}

export function isSpeechSynthesisSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

export function listVoicesForLanguage(language: LanguageCode): VoiceOption[] {
  if (!isSpeechSynthesisSupported()) return [];
  const voices = window.speechSynthesis.getVoices();
  const baseLang = language.split('-')[0].toLowerCase();
  const matching = voices.filter(
    (v) => v.lang.toLowerCase() === language.toLowerCase() || v.lang.toLowerCase().startsWith(baseLang),
  );
  const pool = matching.length > 0 ? matching : voices;
  return pool.map((v) => ({
    uri: v.voiceURI,
    name: v.name,
    lang: v.lang,
    localService: v.localService,
  }));
}

function selectBestVoice(
  language: LanguageCode,
  preferredVoiceUri?: string,
  accentPreference?: 'female' | 'male',
): SpeechSynthesisVoice | null {
  if (!isSpeechSynthesisSupported()) return null;
  const voices = window.speechSynthesis.getVoices();
  if (voices.length === 0) return null;

  if (preferredVoiceUri) {
    const manual = voices.find((v) => v.voiceURI === preferredVoiceUri);
    if (manual) return manual;
  }

  const exactLang = language.toLowerCase();
  const baseLang = exactLang.split('-')[0];
  let candidates = voices.filter((v) => v.lang.toLowerCase() === exactLang);
  if (candidates.length === 0) {
    candidates = voices.filter((v) => v.lang.toLowerCase().startsWith(baseLang));
  }
  if (candidates.length === 0) return null;

  const femaleHints = ['aria', 'jenny', 'zira', 'samantha', 'victoria', 'sofia', 'elena', 'natural', 'female', 'woman', 'nanami', 'xiaoxiao', 'swara', 'tanishaa'];
  const maleHints = ['guy', 'david', 'daniel', 'mark', 'andrew', 'marcus', 'kenji', 'male', 'man', 'keita', 'yunxi', 'madhur', 'bashkar'];

  const scored = candidates.map((voice) => {
    const lower = voice.name.toLowerCase();
    let score = 0;
    if (lower.includes('natural') || lower.includes('neural') || lower.includes('online')) score += 5;
    if (lower.includes('google') || lower.includes('microsoft')) score += 2;
    if (accentPreference === 'female' && femaleHints.some((h) => lower.includes(h))) score += 4;
    if (accentPreference === 'male' && maleHints.some((h) => lower.includes(h))) score += 4;
    return { voice, score };
  });

  scored.sort((a, b) => b.score - a.score);
  return scored[0]?.voice ?? null;
}

function charToViseme(ch: string): VisemeFrame {
  const c = ch.toLowerCase();
  if ('aáàâäãåāあかさたなはまやらわअआ'.includes(c)) {
    return { openness: 0.84, width: 0.56, roundness: 0.25 };
  }
  if ('eéèêëēiíìîïīいきしちにひみりえけせてねへめれइईएऐ'.includes(c)) {
    return { openness: 0.48, width: 0.82, roundness: 0.1 };
  }
  if ('oóòôöõōuúùûüūうくすつぬふむゆるおこそとのほもよろをउऊओऔ'.includes(c)) {
    return { openness: 0.62, width: 0.28, roundness: 0.88 };
  }
  if ('bmpмбп'.includes(c)) {
    return { openness: 0.06, width: 0.45, roundness: 0.15 };
  }
  if ('fv'.includes(c)) {
    return { openness: 0.22, width: 0.6, roundness: 0.1 };
  }
  if (' ,.!?;:—-'.includes(c)) {
    return { openness: 0.08, width: 0.5, roundness: 0.12 };
  }
  return { openness: 0.38, width: 0.54, roundness: 0.3 };
}

class SpeechController {
  private activeTimer: number | null = null;
  private activeCancelToken = 0;
  private activeRecognition: SpeechRecognitionInstanceLike | null = null;

  stopSpeaking(): void {
    this.activeCancelToken += 1;
    if (this.activeTimer !== null && typeof window !== 'undefined') {
      window.clearInterval(this.activeTimer);
      this.activeTimer = null;
    }
    if (isSpeechSynthesisSupported()) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore browser quirks when cancelling empty queue
      }
    }
  }

  speak(options: SpeechSpeakOptions): void {
    this.stopSpeaking();
    const token = this.activeCancelToken;
    const {
      text,
      language,
      pitch = 1,
      rate = 1,
      preferredVoiceUri,
      accentPreference,
      onStart,
      onViseme,
      onEnd,
    } = options;

    if (!text.trim()) {
      onEnd?.();
      return;
    }

    const startVisemePlayback = (estimatedDurationMs: number) => {
      if (typeof window === 'undefined') return;
      const startTime = performance.now();
      const chars = Array.from(text);
      this.activeTimer = window.setInterval(() => {
        if (this.activeCancelToken !== token) return;
        const elapsed = performance.now() - startTime;
        const progress = Math.min(1, elapsed / Math.max(estimatedDurationMs, 600));
        const idx = Math.min(chars.length - 1, Math.floor(progress * chars.length));
        const frame = charToViseme(chars[idx] ?? ' ');
        // Add subtle organic syllable modulation
        const syllableWave = 0.82 + 0.18 * Math.sin(elapsed * 0.032);
        onViseme?.({
          openness: Math.min(1, frame.openness * syllableWave),
          width: frame.width,
          roundness: frame.roundness,
        });
      }, 55);
    };

    const finish = () => {
      if (this.activeCancelToken !== token) return;
      if (this.activeTimer !== null && typeof window !== 'undefined') {
        window.clearInterval(this.activeTimer);
        this.activeTimer = null;
      }
      onViseme?.({ openness: 0, width: 0.52, roundness: 0.1 });
      onEnd?.();
    };

    const estimatedDurationMs = Math.max(1200, Math.min(14000, (text.length / 13) * (1000 / Math.max(0.65, rate))));

    if (!isSpeechSynthesisSupported()) {
      onStart?.();
      startVisemePlayback(estimatedDurationMs);
      window.setTimeout(finish, estimatedDurationMs);
      return;
    }

    try {
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = language;
      utterance.pitch = pitch;
      utterance.rate = Math.max(0.65, Math.min(1.4, rate));

      const chosenVoice = selectBestVoice(language, preferredVoiceUri, accentPreference);
      if (chosenVoice) {
        utterance.voice = chosenVoice;
      }

      let started = false;
      let ended = false;

      const ensureStarted = () => {
        if (started || this.activeCancelToken !== token) return;
        started = true;
        onStart?.();
        startVisemePlayback(estimatedDurationMs);
      };

      utterance.onstart = ensureStarted;
      utterance.onboundary = (event) => {
        if (this.activeCancelToken !== token) return;
        const ch = text[event.charIndex] ?? 'a';
        onViseme?.(charToViseme(ch));
      };
      utterance.onend = () => {
        if (ended) return;
        ended = true;
        finish();
      };
      utterance.onerror = () => {
        if (ended) return;
        ended = true;
        finish();
      };

      // Safety fallback in case a headless browser never fires onstart/onend
      ensureStarted();
      window.speechSynthesis.speak(utterance);
      window.setTimeout(() => {
        if (!ended && this.activeCancelToken === token) {
          ended = true;
          finish();
        }
      }, estimatedDurationMs + 3500);
    } catch {
      onStart?.();
      startVisemePlayback(estimatedDurationMs);
      window.setTimeout(finish, estimatedDurationMs);
    }
  }

  startRecognition(
    language: LanguageCode,
    callbacks: RecognitionSessionCallbacks,
  ): (() => void) | null {
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      callbacks.onError('Browser speech recognition is unavailable. Use text mode or Chrome/Edge for live mic capture.');
      return null;
    }

    this.stopRecognition();
    const recognition = new Ctor();
    recognition.lang = language;
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;

    recognition.onresult = (event) => {
      let interimText = '';
      let finalChunk = '';
      let confidenceSum = 0;
      let finalCount = 0;

      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const result = event.results[i];
        const alt = result[0];
        if (!alt) continue;
        if (result.isFinal) {
          finalChunk += `${alt.transcript} `;
          confidenceSum += alt.confidence > 0 ? alt.confidence : 0.86;
          finalCount += 1;
        } else {
          interimText += alt.transcript;
        }
      }

      if (interimText.trim()) {
        callbacks.onInterim(interimText.trim());
      }
      if (finalChunk.trim()) {
        const avgConf = finalCount > 0 ? confidenceSum / finalCount : 0.86;
        callbacks.onFinal(finalChunk.trim(), avgConf);
      }
    };

    recognition.onerror = (event) => {
      const code = event.error || 'unknown';
      if (code === 'not-allowed' || code === 'service-not-allowed') {
        callbacks.onError('Microphone permission was denied. Allow mic access or type your message below.');
      } else if (code === 'no-speech') {
        callbacks.onError('No speech detected — try speaking a bit closer to your microphone.');
      } else if (code !== 'aborted') {
        callbacks.onError(`Voice capture paused (${code}). You can resume mic or type anytime.`);
      }
    };

    recognition.onend = () => {
      if (this.activeRecognition === recognition) {
        this.activeRecognition = null;
      }
      callbacks.onEnd();
    };

    this.activeRecognition = recognition;
    try {
      recognition.start();
    } catch {
      callbacks.onError('Could not start microphone session. You can continue using text mode.');
      return null;
    }

    return () => this.stopRecognition();
  }

  stopRecognition(): void {
    if (this.activeRecognition) {
      try {
        this.activeRecognition.stop();
      } catch {
        // Ignore already-stopped recognition instance
      }
      this.activeRecognition = null;
    }
  }
}

export const speechService = new SpeechController();
