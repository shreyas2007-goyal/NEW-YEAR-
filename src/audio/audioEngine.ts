import type { MusicTrack } from '../types';

type SynthPreset = NonNullable<MusicTrack['synthPreset']>;

interface PresetScore {
  bpm: number;
  chords: number[][]; // MIDI note arrays
  melodyPattern: number[]; // chord tone indices or -1 for rest
  padType: OscillatorType;
  keyType: OscillatorType;
  filterCutoff: number;
  shimmer: boolean;
  pulseBass: boolean;
  drone?: number; // optional warm tanpura/root fifth drone MIDI
  hihat?: boolean; // optional delicate retro shimmer hat
  octaveLead?: boolean; // optional bright retro bell octave double
}

function midiToHz(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

const SCORES: Record<SynthPreset, PresetScore> = {
  // Original nostalgic upbeat retro synth-pop tune for the 5-4-3-2-1 countdown (pure instrumental)
  'year-as-it-was': {
    bpm: 132,
    chords: [
      [53, 57, 60, 64, 69], // Fmaj7
      [50, 53, 57, 60, 64], // Dm7
      [55, 59, 62, 67, 71], // G6
      [48, 52, 55, 59, 64], // Cmaj7
    ],
    melodyPattern: [4, -1, 3, 4, 2, 3, 4, -1],
    padType: 'triangle',
    keyType: 'sine',
    filterCutoff: 2900,
    shimmer: true,
    pulseBass: true,
    hihat: true,
    octaveLead: true,
  },
  // Pure-instrumental Bollywood & Indian Love Letter tunes (inspired by ragas — zero vocals)
  'raat-ki-baarish': {
    bpm: 66,
    chords: [
      [50, 55, 57, 62, 65], // Dm sus / monsoon mist
      [46, 53, 58, 62, 67], // Bbmaj9
      [48, 55, 60, 64, 67], // Cadd9
      [50, 57, 62, 65, 69], // Dm9
    ],
    melodyPattern: [4, 3, -1, 4, 2, 3, 1, -1],
    padType: 'sine',
    keyType: 'sine',
    filterCutoff: 1450,
    shimmer: true,
    pulseBass: false,
    drone: 38,
  },
  'chandni-wada': {
    bpm: 74,
    chords: [
      [52, 56, 59, 64, 68], // E major warmth
      [49, 52, 56, 59, 64], // C#m7
      [45, 52, 57, 61, 64], // Amaj7
      [47, 54, 59, 63, 66], // B6
    ],
    melodyPattern: [4, 3, 2, 4, -1, 3, 2, 1],
    padType: 'triangle',
    keyType: 'triangle',
    filterCutoff: 2150,
    shimmer: true,
    pulseBass: false,
    drone: 40,
  },
  'dil-ki-baat': {
    bpm: 68,
    chords: [
      [53, 57, 60, 64, 67], // Fmaj9
      [50, 53, 57, 60, 65], // Dm9
      [46, 50, 53, 58, 62], // Bbmaj7
      [48, 52, 55, 60, 64], // C
    ],
    melodyPattern: [4, -1, 3, 4, 2, -1, 3, -1],
    padType: 'sine',
    keyType: 'sine',
    filterCutoff: 1550,
    shimmer: false,
    pulseBass: false,
  },
  'pehli-nazar': {
    bpm: 78,
    chords: [
      [55, 59, 62, 66, 69], // Gmaj9
      [52, 55, 59, 62, 67], // Em7
      [48, 55, 60, 64, 67], // Cmaj7
      [50, 54, 57, 62, 66], // D
    ],
    melodyPattern: [2, 3, 4, 3, 4, 2, 3, 1],
    padType: 'sine',
    keyType: 'triangle',
    filterCutoff: 2300,
    shimmer: true,
    pulseBass: false,
  },
  'shaam-e-yaad': {
    bpm: 60,
    chords: [
      [48, 55, 60, 64, 66], // Lydian/Yaman tint (C with F#)
      [50, 54, 57, 62, 66], // D
      [45, 52, 57, 60, 64], // Am7
      [43, 50, 55, 59, 62], // G
    ],
    melodyPattern: [4, -1, 3, -1, 2, 3, -1, 1],
    padType: 'triangle',
    keyType: 'sine',
    filterCutoff: 1220,
    shimmer: true,
    pulseBass: false,
    drone: 43,
  },
  'khamosh-ishq': {
    bpm: 56,
    chords: [
      [45, 52, 57, 60, 64], // Am9
      [41, 48, 53, 57, 60], // Fmaj7
      [43, 50, 55, 59, 62], // G
      [40, 47, 52, 55, 59], // Em7
    ],
    melodyPattern: [3, -1, 4, -1, 2, -1, 1, -1],
    padType: 'sine',
    keyType: 'sine',
    filterCutoff: 980,
    shimmer: false,
    pulseBass: false,
  },
  'safar-e-2027': {
    bpm: 92,
    chords: [
      [50, 54, 57, 61, 66], // Dmaj9
      [45, 52, 57, 61, 64], // A
      [47, 54, 59, 62, 66], // Bm7
      [43, 50, 55, 59, 62], // G
    ],
    melodyPattern: [4, 2, 3, 4, 2, 3, 4, 3],
    padType: 'triangle',
    keyType: 'triangle',
    filterCutoff: 2250,
    shimmer: true,
    pulseBass: true,
    drone: 38,
  },
  'midnight-arrival': {
    bpm: 64,
    chords: [
      [50, 57, 62, 65, 69], // Dm9
      [46, 53, 58, 62, 65], // Bbmaj7
      [41, 48, 53, 57, 64], // Fmaj7
      [48, 55, 60, 62, 67], // Cadd9
    ],
    melodyPattern: [4, -1, 3, -1, 2, -1, 4, 3],
    padType: 'triangle',
    keyType: 'sine',
    filterCutoff: 1150,
    shimmer: true,
    pulseBass: false,
  },
  'champagne-reverie': {
    bpm: 84,
    chords: [
      [53, 57, 60, 64, 67], // Fmaj9
      [55, 59, 62, 64, 69], // G6(9)
      [52, 55, 59, 62, 67], // Em7
      [45, 52, 57, 59, 64], // Am9
    ],
    melodyPattern: [4, 3, 4, 2, 3, 4, 2, 3],
    padType: 'sine',
    keyType: 'triangle',
    filterCutoff: 2100,
    shimmer: true,
    pulseBass: false,
  },
  'starlit-promise': {
    bpm: 58,
    chords: [
      [44, 51, 56, 60, 63], // Abmaj7
      [51, 55, 58, 63, 67], // Eb
      [41, 48, 53, 56, 60], // Fm7
      [49, 53, 56, 60, 63], // Dbmaj7
    ],
    melodyPattern: [3, -1, 4, -1, 2, -1, 1, -1],
    padType: 'triangle',
    keyType: 'sine',
    filterCutoff: 980,
    shimmer: true,
    pulseBass: false,
  },
  'countdown-pulse': {
    bpm: 112,
    chords: [
      [45, 52, 57, 64], // A5
      [43, 50, 55, 62], // G5
      [41, 48, 53, 60], // F5
      [48, 55, 60, 67], // C5
    ],
    melodyPattern: [0, 2, 3, 2, 0, 2, 3, 3],
    padType: 'sawtooth',
    keyType: 'triangle',
    filterCutoff: 880,
    shimmer: false,
    pulseBass: true,
  },
  'fireworks-overture': {
    bpm: 96,
    chords: [
      [48, 55, 60, 64, 67, 71], // Cmaj7
      [43, 50, 55, 59, 62, 67], // G
      [45, 52, 57, 60, 64, 67], // Am7
      [41, 48, 53, 57, 60, 67], // Fmaj9
    ],
    melodyPattern: [5, 4, 3, 5, 4, 2, 3, 4],
    padType: 'triangle',
    keyType: 'triangle',
    filterCutoff: 2400,
    shimmer: true,
    pulseBass: true,
  },
  'velvet-letter': {
    bpm: 72,
    chords: [
      [51, 55, 58, 62, 65], // Ebmaj9
      [48, 51, 55, 58, 62], // Cm9
      [41, 48, 53, 56, 60], // Fm7
      [46, 53, 56, 60, 63], // Bb13sus4
    ],
    melodyPattern: [4, 2, 3, -1, 4, 3],
    padType: 'sine',
    keyType: 'sine',
    filterCutoff: 1320,
    shimmer: true,
    pulseBass: false,
  },
  'quiet-warmth': {
    bpm: 76,
    chords: [
      [55, 59, 62, 66, 69], // Gmaj9
      [50, 54, 57, 62, 66], // D
      [52, 55, 59, 62, 66], // Em9
      [48, 55, 60, 62, 64], // Cadd9
    ],
    melodyPattern: [3, 4, 2, -1, 3, 2, 1, -1],
    padType: 'triangle',
    keyType: 'sine',
    filterCutoff: 1650,
    shimmer: false,
    pulseBass: false,
  },
  'paper-horizon': {
    bpm: 80,
    chords: [
      [45, 52, 57, 61, 64, 68], // Amaj7
      [52, 56, 59, 64, 68], // E
      [42, 49, 54, 57, 61, 64], // F#m7
      [50, 54, 57, 61, 66], // Dmaj9
    ],
    melodyPattern: [4, -1, 3, 4, 2, -1, 4, 5],
    padType: 'triangle',
    keyType: 'triangle',
    filterCutoff: 1900,
    shimmer: true,
    pulseBass: false,
  },
};

class CinematicAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private reverbNode: ConvolverNode | null = null;
  private reverbWet: GainNode | null = null;
  private htmlAudio: HTMLAudioElement | null = null;
  private loopSource: AudioBufferSourceNode | null = null;
  private loopGain: GainNode | null = null;
  private loopBuffer: AudioBuffer | null = null;
  private loopBufferCache = new Map<string, AudioBuffer>();
  private loopBufferPromises = new Map<string, Promise<AudioBuffer>>();
  private loopProgressTimer: number | null = null;
  private loopStartedAtCtx = 0;
  private loopOffsetSec = 0;
  private playSeq = 0;

  private activeMode: 'none' | 'synth' | 'audio' | 'buffer-loop' = 'none';
  private activePreset: SynthPreset | null = null;
  private activeAudioUrl: string | null = null;
  private synthTimer: number | null = null;
  private synthStep = 0;
  private synthDuration = 180;
  private synthElapsed = 0;
  private lastTickTime = 0;

  private volume = 0.72;
  private duckFactor = 1.0;
  private muted = false;
  private sfxEnabled = true;
  private isPlaying = false;
  private lastBoomAt = 0;
  private lastLaunchAt = 0;
  private onProgressCb: ((current: number, duration: number) => void) | null = null;
  private onEndedCb: (() => void) | null = null;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : this.volume;
      this.masterGain.connect(this.ctx.destination);

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = 0;
      this.musicGain.connect(this.masterGain);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = 0.78;
      this.sfxGain.connect(this.masterGain);

      // Build warm procedural hall impulse response for lush spatial depth
      this.reverbNode = this.ctx.createConvolver();
      this.reverbNode.buffer = this.createImpulseResponse(this.ctx, 2.8, 2.4);
      this.reverbWet = this.ctx.createGain();
      this.reverbWet.gain.value = 0.36;
      this.musicGain.connect(this.reverbNode);
      this.reverbNode.connect(this.reverbWet);
      this.reverbWet.connect(this.masterGain);
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private createImpulseResponse(ctx: AudioContext, seconds: number, decay: number): AudioBuffer {
    const rate = ctx.sampleRate;
    const len = Math.floor(rate * seconds);
    const impulse = ctx.createBuffer(2, len, rate);
    for (let ch = 0; ch < 2; ch++) {
      const data = impulse.getChannelData(ch);
      for (let i = 0; i < len; i++) {
        const env = Math.pow(1 - i / len, decay);
        data[i] = (Math.random() * 2 - 1) * env;
      }
    }
    return impulse;
  }

  public unlock(): boolean {
    const ctx = this.ensureContext();
    return Boolean(ctx && ctx.state === 'running');
  }

  public isContextRunning(): boolean {
    return Boolean(this.ctx && this.ctx.state === 'running');
  }

  private async ensureContextRunning(waitMs = 220): Promise<boolean> {
    const ctx = this.ensureContext();
    if (!ctx) return false;
    if (ctx.state === 'running') return true;
    await Promise.race([
      ctx.resume().catch(() => {}),
      new Promise<void>((resolve) => window.setTimeout(resolve, waitMs)),
    ]);
    return (ctx.state as AudioContextState) === 'running';
  }

  public setCallbacks(
    onProgress: (current: number, duration: number) => void,
    onEnded: () => void
  ): void {
    this.onProgressCb = onProgress;
    this.onEndedCb = onEnded;
  }

  public setVolume(vol: number): void {
    this.volume = Math.max(0, Math.min(1, vol));
    const effective = this.muted ? 0 : this.volume * this.duckFactor;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(effective, this.ctx.currentTime, 0.08);
    }
    if (this.htmlAudio) {
      this.htmlAudio.volume = effective;
    }
  }

  /**
   * Smoothly lowers background music while the voice reader narrates a letter,
   * creating a cinematic audio mix without abruptly stopping the song.
   */
  public setDucking(active: boolean): void {
    this.duckFactor = active ? 0.22 : 1.0;
    const effective = this.muted ? 0 : this.volume * this.duckFactor;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(effective, this.ctx.currentTime, 0.25);
    }
    if (this.htmlAudio) {
      this.fadeHtmlVolume(effective, active ? 350 : 600);
    }
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    const effective = muted ? 0 : this.volume * this.duckFactor;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(effective, this.ctx.currentTime, 0.06);
    }
    if (this.htmlAudio) {
      this.htmlAudio.muted = muted;
      this.htmlAudio.volume = effective;
    }
  }

  public setSfxEnabled(enabled: boolean): void {
    this.sfxEnabled = enabled;
  }

  private stopBufferLoop(fadeSec = 0.25): void {
    if (this.loopProgressTimer !== null) {
      window.clearInterval(this.loopProgressTimer);
      this.loopProgressTimer = null;
    }
    const src = this.loopSource;
    const gain = this.loopGain;
    this.loopSource = null;
    this.loopGain = null;
    if (src && gain && this.ctx) {
      const now = this.ctx.currentTime;
      try {
        gain.gain.cancelScheduledValues(now);
        gain.gain.setValueAtTime(gain.gain.value, now);
        gain.gain.linearRampToValueAtTime(0.0001, now + fadeSec);
        src.stop(now + fadeSec + 0.04);
      } catch {
        try {
          src.stop();
        } catch {
          // already stopped
        }
      }
    }
  }

  /**
   * Decodes a short MP3 clip, trims MP3 encoder silence padding, and bakes a true
   * 1.4-second equal-power (sin/cos) overlap crossfade directly into a seamless
   * AudioBuffer so looping is mathematically continuous with ZERO click or gap.
   */
  private async getSeamlessLoopBuffer(ctx: AudioContext, url: string): Promise<AudioBuffer> {
    const cached = this.loopBufferCache.get(url);
    if (cached) return cached;

    const inflight = this.loopBufferPromises.get(url);
    if (inflight) return inflight;

    const promise = (async () => {
      try {
        const res = await fetch(url);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const arrayBuf = await res.arrayBuffer();
        const raw = await ctx.decodeAudioData(arrayBuf.slice(0));

        const sr = raw.sampleRate;
        const numCh = raw.numberOfChannels;
        const rawLen = raw.length;
        const threshold = 0.0025;

        // Trim leading/trailing encoder padding silence
        let startIdx = 0;
        let endIdx = rawLen - 1;
        while (startIdx < endIdx) {
          let peak = 0;
          for (let ch = 0; ch < numCh; ch++) {
            const v = Math.abs(raw.getChannelData(ch)[startIdx]);
            if (v > peak) peak = v;
          }
          if (peak > threshold) break;
          startIdx++;
        }
        while (endIdx > startIdx) {
          let peak = 0;
          for (let ch = 0; ch < numCh; ch++) {
            const v = Math.abs(raw.getChannelData(ch)[endIdx]);
            if (v > peak) peak = v;
          }
          if (peak > threshold) break;
          endIdx--;
        }

        const trimmedLen = Math.max(1024, endIdx - startIdx + 1);
        const fadeSamples = Math.min(Math.floor(sr * 2.6), Math.floor(trimmedLen * 0.30));
        const outLen = Math.max(1024, trimmedLen - fadeSamples);

        // Measure RMS loudness of the incoming head vs outgoing tail so both blend at identical volume
        let headSq = 0;
        let tailSq = 0;
        let count = 0;
        const tailStartAll = startIdx + outLen;
        for (let ch = 0; ch < numCh; ch++) {
          const sd = raw.getChannelData(ch);
          for (let i = 0; i < fadeSamples; i += 8) {
            const hv = sd[startIdx + i] || 0;
            const tv = sd[tailStartAll + i] || 0;
            headSq += hv * hv;
            tailSq += tv * tv;
            count++;
          }
        }
        const headRms = Math.sqrt(headSq / Math.max(1, count));
        const tailRms = Math.sqrt(tailSq / Math.max(1, count));
        const targetRms = (headRms + tailRms) * 0.5 || headRms || 1;
        const headMatch = headRms > 0.005 ? Math.max(0.75, Math.min(1.35, targetRms / headRms)) : 1;
        const tailMatch = tailRms > 0.005 ? Math.max(0.75, Math.min(1.35, targetRms / tailRms)) : 1;

        const out = ctx.createBuffer(numCh, outLen, sr);
        for (let ch = 0; ch < numCh; ch++) {
          const srcData = raw.getChannelData(ch);
          const dstData = out.getChannelData(ch);
          const tailStart = startIdx + outLen;

          // Long 2.6s RMS-matched equal-power crossfade keeps loudness & tone flat across the seam
          for (let i = 0; i < fadeSamples; i++) {
            const t = i / fadeSamples;
            const shaped = 0.5 - 0.5 * Math.cos(Math.PI * t); // smooth S-curve
            const fadeIn = Math.sin(shaped * Math.PI * 0.5);
            const fadeOut = Math.cos(shaped * Math.PI * 0.5);
            const headSample = (srcData[startIdx + i] || 0) * headMatch;
            const tailSample = (srcData[tailStart + i] || 0) * tailMatch;
            dstData[i] = headSample * fadeIn + tailSample * fadeOut;
          }
          // Smoothly ramp gain matching back to 1.0 over first 0.35s of body so zero step exists
          const settleLen = Math.min(Math.floor(sr * 0.35), outLen - fadeSamples);
          for (let i = fadeSamples; i < fadeSamples + settleLen; i++) {
            const p = (i - fadeSamples) / Math.max(1, settleLen);
            const g = headMatch + (1 - headMatch) * p;
            dstData[i] = (srcData[startIdx + i] || 0) * g;
          }
          for (let i = fadeSamples + settleLen; i < outLen; i++) {
            dstData[i] = srcData[startIdx + i] || 0;
          }
        }

        this.loopBufferCache.set(url, out);
        return out;
      } finally {
        this.loopBufferPromises.delete(url);
      }
    })();

    this.loopBufferPromises.set(url, promise);
    return promise;
  }

  private startBufferLoopNode(ctx: AudioContext, buf: AudioBuffer, offsetSec = 0): void {
    this.stopBufferLoop(0.15);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    src.loopStart = 0;
    src.loopEnd = buf.duration;

    // Gentle mastering chain: warm tone smoothing + smooth broadcast compressor keeps volume flat
    const toneFilter = ctx.createBiquadFilter();
    toneFilter.type = 'lowpass';
    toneFilter.frequency.value = 11500;
    toneFilter.Q.value = 0.5;

    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.value = -20;
    compressor.knee.value = 18;
    compressor.ratio.value = 3.2;
    compressor.attack.value = 0.02;
    compressor.release.value = 0.28;

    const gain = ctx.createGain();
    const now = ctx.currentTime;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.92, now + 0.75);

    src.connect(toneFilter);
    toneFilter.connect(compressor);
    compressor.connect(gain);
    if (this.masterGain) {
      gain.connect(this.masterGain);
    }
    if (this.reverbNode && this.reverbWet) {
      // Soft ambient glue reverb keeps harmonic wash unbroken across the entire loop
      const send = ctx.createGain();
      send.gain.value = 0.16;
      gain.connect(send);
      send.connect(this.reverbNode);
    }

    const safeOffset = ((offsetSec % buf.duration) + buf.duration) % buf.duration;
    this.loopSource = src;
    this.loopGain = gain;
    this.loopBuffer = buf;
    this.loopOffsetSec = safeOffset;
    this.loopStartedAtCtx = now;
    src.start(now, safeOffset);

    this.loopProgressTimer = window.setInterval(() => {
      if (!this.isPlaying || !this.ctx || !this.loopBuffer) return;
      const elapsed = (this.ctx.currentTime - this.loopStartedAtCtx + this.loopOffsetSec) % this.loopBuffer.duration;
      this.onProgressCb?.(elapsed, this.loopBuffer.duration);
    }, 120);
  }

  public async playTrack(track: MusicTrack, startOffsetSec = 0): Promise<boolean> {
    const ctx = this.ensureContext();
    if (!ctx) return false;

    if (track.playbackSource === 'synth' && track.synthPreset) {
      // Smooth switch if already playing same preset
      if (
        this.activeMode === 'synth' &&
        this.activePreset === track.synthPreset &&
        this.isPlaying &&
        ctx.state === 'running'
      ) {
        return true;
      }
      const running = await this.ensureContextRunning(220);
      if (!running) {
        this.isPlaying = false;
        return false;
      }
      this.playSeq++;
      this.stopHtmlAudio();
      this.stopBufferLoop(0.5);
      this.stopSynthTimer();
      this.activeMode = 'synth';
      this.activePreset = track.synthPreset;
      this.activeAudioUrl = null;
      this.synthDuration = Math.max(30, track.durationSec || 180);
      this.synthElapsed = 0;
      this.synthStep = 0;
      this.isPlaying = true;
      this.startSynthLoop(track.synthPreset);
      this.fadeMusicGain(0.85, 1.1);
      return true;
    }

    if (track.playbackSource === 'audio' && track.audioUrl) {
      // Seamless Web Audio equal-power crossfade loop for short clips (eliminates "bop-bop" seams!)
      const useSeamlessBuffer = (track.durationSec || 180) <= 25 && !track.isUserUpload;
      if (useSeamlessBuffer) {
        if (
          this.activeMode === 'buffer-loop' &&
          this.activeAudioUrl === track.audioUrl &&
          this.isPlaying &&
          ctx.state === 'running'
        ) {
          return true;
        }
        // Preload/decode immediately in background even while context awaits a gesture
        const bufPromise = this.getSeamlessLoopBuffer(ctx, track.audioUrl).catch(() => null);
        const running = await this.ensureContextRunning(220);
        if (!running) {
          this.isPlaying = false;
          return false;
        }
        const seq = ++this.playSeq;
        this.stopSynthTimer();
        this.fadeMusicGain(0, 0.35);
        this.stopHtmlAudio();
        const buf = await bufPromise;
        if (this.playSeq !== seq) {
          return this.isPlaying && ctx.state === 'running';
        }
        if (buf && ctx.state === 'running') {
          this.activeMode = 'buffer-loop';
          this.activeAudioUrl = track.audioUrl;
          this.activePreset = null;
          this.isPlaying = true;
          this.startBufferLoopNode(ctx, buf, startOffsetSec);
          return true;
        }
        if (!ctx || ctx.state !== 'running') {
          this.isPlaying = false;
          return false;
        }
        // Fallback cleanly to HTML5 Audio if decode fails
      }

      if (this.activeMode === 'audio' && this.activeAudioUrl === track.audioUrl && this.htmlAudio) {
        if (this.isPlaying && !this.htmlAudio.paused) {
          return true;
        }
        try {
          await this.htmlAudio.play();
          this.isPlaying = true;
          this.fadeHtmlVolume(this.muted ? 0 : this.volume * this.duckFactor, 700);
          return true;
        } catch {
          return false;
        }
      }
      this.stopSynthTimer();
      this.stopBufferLoop(0.5);
      this.fadeMusicGain(0, 0.35);
      this.stopHtmlAudio();

      const el = new Audio(track.audioUrl);
      el.loop = true;
      el.preload = 'auto';
      el.crossOrigin = 'anonymous';
      el.muted = this.muted;
      el.volume = 0;
      el.addEventListener('timeupdate', () => {
        if (this.onProgressCb && Number.isFinite(el.duration) && el.duration > 0) {
          this.onProgressCb(el.currentTime, el.duration);
        }
      });
      el.addEventListener('ended', () => {
        if (!el.loop && this.onEndedCb) this.onEndedCb();
      });

      this.htmlAudio = el;
      this.activeMode = 'audio';
      this.activeAudioUrl = track.audioUrl;
      this.activePreset = null;

      try {
        await el.play();
        if (startOffsetSec > 0 && Number.isFinite(el.duration) && startOffsetSec < el.duration) {
          el.currentTime = startOffsetSec;
        } else if (startOffsetSec > 0) {
          const applyOffset = () => {
            if (Number.isFinite(el.duration) && startOffsetSec < el.duration) {
              el.currentTime = startOffsetSec;
            }
          };
          el.addEventListener('loadedmetadata', applyOffset, { once: true });
        }
        this.isPlaying = true;
        this.fadeHtmlVolume(this.muted ? 0 : this.volume * this.duckFactor, 900);
        return true;
      } catch {
        this.isPlaying = false;
        return false;
      }
    }

    return false;
  }

  public pause(): void {
    this.playSeq++;
    this.isPlaying = false;
    if (this.activeMode === 'buffer-loop') {
      if (this.ctx && this.loopBuffer) {
        this.loopOffsetSec =
          (this.ctx.currentTime - this.loopStartedAtCtx + this.loopOffsetSec) %
          this.loopBuffer.duration;
      }
      this.stopBufferLoop(0.38);
    }
    if (this.activeMode === 'synth') {
      this.fadeMusicGain(0, 0.45);
      this.stopSynthTimer();
    }
    if (this.activeMode === 'audio' && this.htmlAudio) {
      this.fadeHtmlVolume(0, 320, () => {
        this.htmlAudio?.pause();
      });
    }
  }

  public async playDirectUrl(url: string): Promise<boolean> {
    this.playSeq++;
    this.stopSynthTimer();
    this.stopBufferLoop(0.45);
    this.fadeMusicGain(0, 0.25);
    this.stopHtmlAudio();
    const el = new Audio(url);
    el.loop = true;
    el.preload = 'auto';
    el.muted = this.muted;
    el.volume = 0;
    el.addEventListener('timeupdate', () => {
      if (this.onProgressCb && Number.isFinite(el.duration) && el.duration > 0) {
        this.onProgressCb(el.currentTime, el.duration);
      }
    });
    this.htmlAudio = el;
    this.activeMode = 'audio';
    this.activeAudioUrl = url;
    this.activePreset = null;
    try {
      await el.play();
      this.isPlaying = true;
      this.fadeHtmlVolume(this.muted ? 0 : this.volume * this.duckFactor, 750);
      return true;
    } catch {
      this.isPlaying = false;
      return false;
    }
  }

  public resume(): void {
    if (this.activeMode === 'buffer-loop' && this.loopBuffer) {
      const ctx = this.ensureContext();
      if (ctx) {
        this.isPlaying = true;
        this.startBufferLoopNode(ctx, this.loopBuffer, this.loopOffsetSec);
      }
    } else if (this.activeMode === 'synth' && this.activePreset) {
      this.ensureContext();
      this.isPlaying = true;
      this.startSynthLoop(this.activePreset);
      this.fadeMusicGain(0.85, 0.8);
    } else if (this.activeMode === 'audio' && this.htmlAudio) {
      this.htmlAudio.play().then(() => {
        this.isPlaying = true;
        this.fadeHtmlVolume(this.muted ? 0 : this.volume * this.duckFactor, 600);
      }).catch(() => {});
    }
  }

  public seek(ratio: number): void {
    const clamped = Math.max(0, Math.min(1, ratio));
    if (this.activeMode === 'buffer-loop' && this.loopBuffer && this.ctx) {
      const targetSec = clamped * this.loopBuffer.duration;
      if (this.isPlaying) {
        this.startBufferLoopNode(this.ctx, this.loopBuffer, targetSec);
      } else {
        this.loopOffsetSec = targetSec;
      }
      this.onProgressCb?.(targetSec, this.loopBuffer.duration);
    } else if (this.activeMode === 'audio' && this.htmlAudio && Number.isFinite(this.htmlAudio.duration) && this.htmlAudio.duration > 0) {
      this.htmlAudio.currentTime = clamped * this.htmlAudio.duration;
      this.onProgressCb?.(this.htmlAudio.currentTime, this.htmlAudio.duration);
    } else if (this.activeMode === 'synth') {
      this.synthElapsed = clamped * this.synthDuration;
      this.onProgressCb?.(this.synthElapsed, this.synthDuration);
    }
  }

  public stop(): void {
    this.playSeq++;
    this.pause();
    this.stopBufferLoop(0.2);
    this.activeMode = 'none';
    this.activePreset = null;
    this.activeAudioUrl = null;
    this.loopBuffer = null;
    this.stopHtmlAudio();
  }

  private fadeMusicGain(target: number, seconds: number): void {
    if (!this.musicGain || !this.ctx) return;
    const now = this.ctx.currentTime;
    this.musicGain.gain.cancelScheduledValues(now);
    this.musicGain.gain.setValueAtTime(this.musicGain.gain.value, now);
    this.musicGain.gain.linearRampToValueAtTime(target, now + seconds);
  }

  private fadeHtmlVolume(target: number, durationMs: number, onDone?: () => void): void {
    const el = this.htmlAudio;
    if (!el) return;
    const start = el.volume;
    const steps = 12;
    const stepMs = Math.max(16, durationMs / steps);
    let i = 0;
    const timer = window.setInterval(() => {
      i++;
      const p = i / steps;
      if (this.htmlAudio !== el) {
        window.clearInterval(timer);
        return;
      }
      el.volume = Math.max(0, Math.min(1, start + (target - start) * p));
      if (i >= steps) {
        window.clearInterval(timer);
        onDone?.();
      }
    }, stepMs);
  }

  private stopHtmlAudio(): void {
    if (this.htmlAudio) {
      this.htmlAudio.pause();
      this.htmlAudio.src = '';
      this.htmlAudio = null;
    }
  }

  private stopSynthTimer(): void {
    if (this.synthTimer !== null) {
      window.clearInterval(this.synthTimer);
      this.synthTimer = null;
    }
  }

  private startSynthLoop(preset: SynthPreset): void {
    const score = SCORES[preset];
    const beatsPerBar = score.melodyPattern.length;
    const stepMs = Math.round(((60 / score.bpm) * 1000) / (beatsPerBar >= 8 ? 2 : 1));
    this.lastTickTime = performance.now();

    const triggerStep = () => {
      if (!this.isPlaying || !this.ctx || !this.musicGain) return;
      const nowPerf = performance.now();
      const dt = (nowPerf - this.lastTickTime) / 1000;
      this.lastTickTime = nowPerf;
      this.synthElapsed = (this.synthElapsed + dt) % this.synthDuration;
      this.onProgressCb?.(this.synthElapsed, this.synthDuration);

      const barIndex = Math.floor(this.synthStep / beatsPerBar) % score.chords.length;
      const beatInBar = this.synthStep % beatsPerBar;
      const chord = score.chords[barIndex];
      const now = this.ctx.currentTime;

      // Play lush pad chord on beat 0
      if (beatInBar === 0) {
        const barSec = (stepMs * beatsPerBar) / 1000;
        this.playPadChord(chord, now, barSec * 1.18, score.padType, score.filterCutoff);
        if (score.drone) {
          this.playTanpuraDrone(midiToHz(score.drone), now, barSec * 1.2);
        }
      }

      // Soft melodic felt-key, flute, or bright retro bell note
      const noteIdx = score.melodyPattern[beatInBar];
      if (noteIdx >= 0 && noteIdx < chord.length) {
        const midi = chord[noteIdx] + (score.shimmer && beatInBar % 4 === 2 ? 12 : 0);
        this.playFeltNote(midiToHz(midi), now, (stepMs / 1000) * 2.2, score.keyType, score.shimmer ? 0.088 : 0.075);
        if (score.octaveLead) {
          this.playFeltNote(midiToHz(midi + 12), now + 0.008, (stepMs / 1000) * 1.35, 'sine', 0.042);
        }
      }

      // Subtle nostalgic retro hi-hat shimmer for upbeat countdown vibe
      if (score.hihat && beatInBar % 2 === 1) {
        this.playSoftHat(now);
      }

      // Warm pulse bass on countdown / fireworks
      if (score.pulseBass && beatInBar % 2 === 0) {
        this.playSoftBass(midiToHz(chord[0] - 12), now, (stepMs / 1000) * 1.2);
      }

      this.synthStep++;
    };

    triggerStep();
    this.synthTimer = window.setInterval(triggerStep, stepMs);
  }

  private playPadChord(midis: number[], start: number, duration: number, type: OscillatorType, cutoff: number): void {
    if (!this.ctx || !this.musicGain) return;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(cutoff * 0.72, start);
    filter.frequency.linearRampToValueAtTime(cutoff, start + duration * 0.45);
    filter.frequency.linearRampToValueAtTime(cutoff * 0.65, start + duration);
    filter.Q.value = 0.7;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(0.048, start + Math.min(1.4, duration * 0.28));
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration + 0.6);

    filter.connect(gain);
    gain.connect(this.musicGain);

    for (const m of midis.slice(0, 5)) {
      const osc = this.ctx.createOscillator();
      osc.type = type;
      osc.frequency.setValueAtTime(midiToHz(m), start);
      osc.detune.setValueAtTime((Math.random() - 0.5) * 9, start);
      osc.connect(filter);
      osc.start(start);
      osc.stop(start + duration + 0.65);
    }
  }

  private playFeltNote(hz: number, start: number, duration: number, type: OscillatorType, peak: number): void {
    if (!this.ctx || !this.musicGain) return;
    const osc = this.ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(hz, start);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(hz * 3.8, start);
    filter.frequency.exponentialRampToValueAtTime(Math.max(400, hz * 1.4), start + duration);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(peak, start + 0.032);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicGain);

    osc.start(start);
    osc.stop(start + duration + 0.05);
  }

  private playTanpuraDrone(hz: number, start: number, duration: number): void {
    if (!this.ctx || !this.musicGain) return;
    for (const ratio of [1, 1.5]) {
      const osc = this.ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(hz * ratio, start);
      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(340, start);
      lp.Q.value = 1.6;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, start);
      g.gain.linearRampToValueAtTime(0.018, start + 0.8);
      g.gain.exponentialRampToValueAtTime(0.0001, start + duration);
      osc.connect(lp);
      lp.connect(g);
      g.connect(this.musicGain);
      osc.start(start);
      osc.stop(start + duration + 0.1);
    }
  }

  private playSoftHat(start: number): void {
    if (!this.ctx || !this.musicGain) return;
    const len = Math.floor(this.ctx.sampleRate * 0.045);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2);
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const hp = this.ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(6800, start);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.022, start);
    g.gain.exponentialRampToValueAtTime(0.0001, start + 0.045);
    src.connect(hp);
    hp.connect(g);
    g.connect(this.musicGain);
    src.start(start);
  }

  private playSoftBass(hz: number, start: number, duration: number): void {
    if (!this.ctx || !this.musicGain) return;
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(hz, start);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(0.11, start + 0.035);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);

    osc.connect(gain);
    gain.connect(this.musicGain);
    osc.start(start);
    osc.stop(start + duration + 0.05);
  }

  // =========================================================================
  // Cinematic Sound Effects (Countdown, Fireworks, Envelope Wax Seal & Paper)
  // =========================================================================

  public playCountdownTick(num: number): void {
    if (!this.sfxEnabled || this.muted) return;
    // Keep real music playback completely smooth without "bop-bop" sub-bass ticks clashing over the tune
    if (this.activeMode === 'buffer-loop' || this.activeMode === 'audio') {
      return;
    }
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;
    const step = Math.max(0, 5 - num); // 0..4 rising pitch

    // Warm glass chime
    const chime = ctx.createOscillator();
    chime.type = 'sine';
    const baseHz = midiToHz(62 + step * 2);
    chime.frequency.setValueAtTime(baseHz, now);

    const cGain = ctx.createGain();
    cGain.gain.setValueAtTime(0.0001, now);
    cGain.gain.linearRampToValueAtTime(0.18 + step * 0.025, now + 0.014);
    cGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.85);

    chime.connect(cGain);
    cGain.connect(this.sfxGain);
    chime.start(now);
    chime.stop(now + 0.9);

    // Subtle heartbeat sub pulse
    const sub = ctx.createOscillator();
    sub.type = 'triangle';
    sub.frequency.setValueAtTime(92 + step * 8, now);
    sub.frequency.exponentialRampToValueAtTime(42, now + 0.28);

    const sGain = ctx.createGain();
    sGain.gain.setValueAtTime(0.0001, now);
    sGain.gain.linearRampToValueAtTime(0.24, now + 0.02);
    sGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.34);

    sub.connect(sGain);
    sGain.connect(this.sfxGain);
    sub.start(now);
    sub.stop(now + 0.36);
  }

  public playZeroFlash(): void {
    if (!this.sfxEnabled || this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;

    // Celebratory open chord
    for (const midi of [48, 60, 64, 67, 72, 76]) {
      const osc = ctx.createOscillator();
      osc.type = midi < 60 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(midiToHz(midi), now);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(midi < 60 ? 0.12 : 0.075, now + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 2.4);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 2.5);
    }
    this.playFireworkBoom(1.1);
  }

  public playFireworkLaunch(): void {
    if (!this.sfxEnabled || this.muted) return;
    const nowPerf = performance.now();
    if (nowPerf - this.lastLaunchAt < 140) return;
    this.lastLaunchAt = nowPerf;

    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;

    const len = Math.floor(ctx.sampleRate * 0.42);
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(620, now);
    bp.frequency.exponentialRampToValueAtTime(2600, now + 0.36);
    bp.Q.value = 3.2;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.045, now + 0.06);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.42);

    noise.connect(bp);
    bp.connect(gain);
    gain.connect(this.sfxGain);
    noise.start(now);
  }

  public playFireworkBoom(intensity = 0.8): void {
    if (!this.sfxEnabled || this.muted) return;
    const nowPerf = performance.now();
    if (nowPerf - this.lastBoomAt < 95) return;
    this.lastBoomAt = nowPerf;

    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;
    const clamped = Math.max(0.35, Math.min(1.2, intensity));

    // Distant aerial thump
    const thump = ctx.createOscillator();
    thump.type = 'sine';
    thump.frequency.setValueAtTime(110 + Math.random() * 25, now);
    thump.frequency.exponentialRampToValueAtTime(34, now + 0.38);

    const tGain = ctx.createGain();
    tGain.gain.setValueAtTime(0.0001, now);
    tGain.gain.linearRampToValueAtTime(0.16 * clamped, now + 0.012);
    tGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.44);

    thump.connect(tGain);
    tGain.connect(this.sfxGain);
    thump.start(now);
    thump.stop(now + 0.46);

    // Filtered crackle burst
    const len = Math.floor(ctx.sampleRate * 0.65);
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) {
      const env = Math.pow(1 - i / len, 2.2);
      const sparkle = i > len * 0.12 && Math.random() > 0.96 ? 1.8 : 0.7;
      data[i] = (Math.random() * 2 - 1) * env * sparkle;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(1900, now);
    lp.frequency.exponentialRampToValueAtTime(420, now + 0.62);

    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.11 * clamped, now);
    nGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.64);

    noise.connect(lp);
    lp.connect(nGain);
    nGain.connect(this.sfxGain);
    noise.start(now);
  }

  public playWaxSealBreak(): void {
    if (!this.sfxEnabled || this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;

    // Crisp wax snap
    const len = Math.floor(ctx.sampleRate * 0.16);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.6);
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;

    const hp = ctx.createBiquadFilter();
    hp.type = 'bandpass';
    hp.frequency.setValueAtTime(1650, now);
    hp.Q.value = 1.8;

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.28, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);

    src.connect(hp);
    hp.connect(g);
    g.connect(this.sfxGain);
    src.start(now);

    // Subtle soft chime welcoming the opened letter
    const chime = ctx.createOscillator();
    chime.type = 'sine';
    chime.frequency.setValueAtTime(523.25, now + 0.08);
    const cg = ctx.createGain();
    cg.gain.setValueAtTime(0.0001, now + 0.08);
    cg.gain.linearRampToValueAtTime(0.075, now + 0.14);
    cg.gain.exponentialRampToValueAtTime(0.0001, now + 1.4);
    chime.connect(cg);
    cg.connect(this.sfxGain);
    chime.start(now + 0.08);
    chime.stop(now + 1.45);
  }

  public playPaperUnfold(): void {
    if (!this.sfxEnabled || this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;
    const len = Math.floor(ctx.sampleRate * 0.45);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      const env = Math.sin((i / len) * Math.PI);
      d[i] = (Math.random() * 2 - 1) * env;
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(900, now);
    bp.frequency.linearRampToValueAtTime(1750, now + 0.28);
    bp.Q.value = 1.1;

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.055, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.45);

    src.connect(bp);
    bp.connect(g);
    g.connect(this.sfxGain);
    src.start(now);
  }
}

export const audioEngine = new CinematicAudioEngine();
