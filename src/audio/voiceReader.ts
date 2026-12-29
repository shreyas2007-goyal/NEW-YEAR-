/**
 * Expressive Voice Narration Engine for A Letter to 2027.
 * Ranks natural OS/browser SpeechSynthesis voices (Microsoft Aria/Neerja/Swara/Natural,
 * Google UK/US/Hindi, Apple Samantha/Veena/Rishi/Karen/Moira) so letters sound warm,
 * intimate, and human rather than robotic. Supports Hindi + English auto-detection,
 * paragraph-by-paragraph highlighting, pause/resume, and automatic background music ducking.
 */

export interface RankedVoiceOption {
  voice: SpeechSynthesisVoice;
  name: string;
  label: string;
  lang: string;
  isNatural: boolean;
  score: number;
}

const PREMIUM_PATTERNS: Array<[RegExp, number]> = [
  [/natural|neural|online/i, 40],
  [/aria|jenny|neerja|swara|libby|sonia|ryan|madhur|prabhat/i, 30],
  [/samantha|karen|moira|tessa|veena|rishi|lekha|daniel|oliver/i, 26],
  [/google\s+uk\s+english\s+female/i, 24],
  [/google\s+हिन्दी|google\s+hindi/i, 24],
  [/google\s+us\s+english/i, 20],
  [/zira|heera|kalpana|hazel|susan/i, 12],
];

function scoreVoice(v: SpeechSynthesisVoice): number {
  let score = 0;
  if (/^en(-|_)(IN|GB|US)/i.test(v.lang)) score += 18;
  else if (/^en/i.test(v.lang)) score += 12;
  else if (/^hi/i.test(v.lang)) score += 18;
  else return -10;

  for (const [pattern, pts] of PREMIUM_PATTERNS) {
    if (pattern.test(v.name)) score += pts;
  }
  if (!v.localService) score += 8;
  return score;
}

function prettifyVoiceLabel(v: SpeechSynthesisVoice): string {
  const cleanName = v.name
    .replace(/^Microsoft\s+/i, '')
    .replace(/^Google\s+/i, '')
    .replace(/\s+Online\s+\(Natural\)\s*-\s*/i, ' · Natural ')
    .replace(/\s+-\s+.+$/, '')
    .trim();
  const region =
    /hi/i.test(v.lang)
      ? 'Hindi'
      : /en-IN/i.test(v.lang)
        ? 'India'
        : /en-GB/i.test(v.lang)
          ? 'UK'
          : /en-US/i.test(v.lang)
            ? 'US'
            : v.lang;
  return `${cleanName} (${region})`;
}

export function getRankedVoices(): RankedVoiceOption[] {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return [];
  const raw = window.speechSynthesis.getVoices();
  const ranked = raw
    .map((voice) => ({
      voice,
      name: voice.name,
      label: prettifyVoiceLabel(voice),
      lang: voice.lang,
      isNatural: /natural|neural|online|google|samantha|veena|neerja|swara/i.test(voice.name),
      score: scoreVoice(voice),
    }))
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score);

  // Deduplicate by voice name
  const seen = new Set<string>();
  return ranked.filter((item) => {
    if (seen.has(item.name)) return false;
    seen.add(item.name);
    return true;
  }).slice(0, 14);
}

export function isVoiceSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

export function detectHindiText(text: string): boolean {
  return /[\u0900-\u097F]/.test(text);
}

export interface VoiceReadCallbacks {
  onParagraphChange?: (idx: number) => void;
  onStateChange?: (state: 'idle' | 'speaking' | 'paused') => void;
  onEnd?: () => void;
}

export interface VoiceReadOptions {
  voiceName?: string;
  rate?: number;
  pitch?: number;
}

class LetterVoiceReader {
  private queue: string[] = [];
  private currentIndex = 0;
  private options: VoiceReadOptions = { rate: 0.92, pitch: 1.0 };
  private callbacks: VoiceReadCallbacks = {};
  private state: 'idle' | 'speaking' | 'paused' = 'idle';
  private runId = 0;

  public speakParagraphs(
    paragraphs: string[],
    options: VoiceReadOptions,
    callbacks: VoiceReadCallbacks
  ): boolean {
    if (!isVoiceSupported()) return false;
    const cleaned = paragraphs.map((p) => p.trim()).filter(Boolean);
    if (cleaned.length === 0) return false;

    this.stop();
    this.runId += 1;
    const myRunId = this.runId;
    this.queue = cleaned;
    this.currentIndex = 0;
    this.options = options;
    this.callbacks = callbacks;
    this.state = 'speaking';
    this.callbacks.onStateChange?.('speaking');
    this.speakCurrent(myRunId);
    return true;
  }

  public speakSingle(
    text: string,
    options: VoiceReadOptions,
    callbacks: VoiceReadCallbacks = {}
  ): boolean {
    return this.speakParagraphs([text], options, callbacks);
  }

  private pickVoice(text: string): SpeechSynthesisVoice | null {
    const voices = getRankedVoices();
    if (voices.length === 0) return null;

    if (detectHindiText(text)) {
      const hindi = voices.find((v) => /^hi/i.test(v.lang));
      if (hindi) return hindi.voice;
    }

    if (this.options.voiceName) {
      const explicit = voices.find((v) => v.name === this.options.voiceName);
      if (explicit) return explicit.voice;
    }

    return voices[0].voice;
  }

  private speakCurrent(myRunId: number): void {
    if (myRunId !== this.runId || this.currentIndex >= this.queue.length) {
      if (myRunId === this.runId) {
        this.state = 'idle';
        this.callbacks.onParagraphChange?.(-1);
        this.callbacks.onStateChange?.('idle');
        this.callbacks.onEnd?.();
      }
      return;
    }

    const text = this.queue[this.currentIndex];
    const utterance = new SpeechSynthesisUtterance(text);
    const chosenVoice = this.pickVoice(text);
    if (chosenVoice) {
      utterance.voice = chosenVoice;
      utterance.lang = chosenVoice.lang;
    } else if (detectHindiText(text)) {
      utterance.lang = 'hi-IN';
    } else {
      utterance.lang = 'en-IN';
    }

    utterance.rate = Math.max(0.7, Math.min(1.25, this.options.rate ?? 0.92));
    utterance.pitch = Math.max(0.8, Math.min(1.2, this.options.pitch ?? 1.0));
    utterance.volume = 1;

    this.callbacks.onParagraphChange?.(this.currentIndex);

    utterance.onend = () => {
      if (myRunId !== this.runId) return;
      // Gentle cinematic breath pause between paragraphs
      window.setTimeout(() => {
        if (myRunId !== this.runId || this.state === 'paused') return;
        this.currentIndex += 1;
        this.speakCurrent(myRunId);
      }, 360);
    };

    utterance.onerror = () => {
      if (myRunId !== this.runId) return;
      this.stop();
    };

    window.speechSynthesis.speak(utterance);
  }

  public pause(): void {
    if (!isVoiceSupported() || this.state !== 'speaking') return;
    window.speechSynthesis.pause();
    this.state = 'paused';
    this.callbacks.onStateChange?.('paused');
  }

  public resume(): void {
    if (!isVoiceSupported() || this.state !== 'paused') return;
    window.speechSynthesis.resume();
    this.state = 'speaking';
    this.callbacks.onStateChange?.('speaking');
  }

  public stop(): void {
    this.runId += 1;
    this.state = 'idle';
    if (isVoiceSupported()) {
      window.speechSynthesis.cancel();
    }
    this.callbacks.onParagraphChange?.(-1);
    this.callbacks.onStateChange?.('idle');
  }

  public getState(): 'idle' | 'speaking' | 'paused' {
    return this.state;
  }
}

export const voiceReader = new LetterVoiceReader();
