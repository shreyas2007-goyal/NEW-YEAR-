import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Volume2, VolumeX, RotateCcw, SkipForward, Play } from 'lucide-react';
import { FireworksCanvas } from './FireworksCanvas';
import { useMusic } from '../../audio/MusicContext';
import { audioEngine } from '../../audio/audioEngine';
import { useSettings } from '../../context/SettingsContext';

/**
 * New cinematic flow:
 * 1. COUNTDOWN FIRST (5 → 4 → 3 → 2 → 1) with nostalgic retro synth-pop tune,
 *    original poetic "year as it was" lines, rotating golden astrolabe ring & spark bursts!
 * 2. FLASH transition at zero
 * 3. REVEAL 1: "Happy New Year" (letter-by-letter shimmer + anamorphic gold flare)
 * 4. REVEAL 2: "2027" (monumental engraved gold scale & sweep)
 * 5. PHOTO REVEAL (when a featured personal photo is supplied): slides in right after "2027"!
 * 6. REVEAL 3: Personalized Receiver Name (or general greeting)
 * 7. INTERACTIVE FIREWORKS FINALE
 */
type OpeningPhase =
  | 'countdown'
  | 'flash'
  | 'reveal-1'
  | 'reveal-2'
  | 'photo-reveal'
  | 'reveal-3'
  | 'fireworks';

interface OpeningExperienceProps {
  receiverName: string | null;
  featuredPhotoUrl?: string | null;
  featuredPhotoCaption?: string | null;
  onComplete: () => void;
}

const COUNTDOWN_POETIC_LINES: Record<number, { line: string; tag: string }> = {
  5: { line: 'Keep the good parts from this year.', tag: '2026' },
  4: { line: 'Leave the hard days behind.', tag: '2026' },
  3: { line: 'Nothing stays the same.', tag: 'COUNTDOWN' },
  2: { line: 'Almost midnight.', tag: 'COUNTDOWN' },
  1: { line: 'Here we go.', tag: '2027' },
};

function DustParticles({ intensity = 1, burstKey = 0 }: { intensity?: number; burstKey?: number }) {
  const dots = useMemo(
    () =>
      Array.from({ length: Math.round(40 * intensity) }, (_, i) => ({
        id: i,
        left: `${(i * 29.7 + 7) % 100}%`,
        top: `${(i * 47.3 + 11) % 100}%`,
        size: 1.5 + (i % 3) * 0.9,
        delay: (i * 0.31) % 3.5,
        duration: 4.5 + (i % 5) * 1.1,
      })),
    [intensity]
  );

  // Radial spark burst fired on each countdown digit change
  const burstSparks = useMemo(
    () =>
      Array.from({ length: 28 }, (_, i) => {
        const angle = (i / 28) * Math.PI * 2;
        const dist = 160 + (i % 4) * 55;
        return {
          id: `${burstKey}-${i}`,
          tx: Math.cos(angle) * dist,
          ty: Math.sin(angle) * dist,
          size: 2.2 + (i % 3) * 1.2,
          gold: i % 3 !== 0,
        };
      }),
    [burstKey]
  );

  return (
    <div className="pointer-events-none fixed inset-0 overflow-hidden" aria-hidden="true">
      {dots.map((d) => (
        <motion.span
          key={d.id}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: [0, 0.72, 0.14, 0.65, 0], y: -44 }}
          transition={{ duration: d.duration, delay: d.delay, repeat: Infinity, ease: 'easeInOut' }}
          style={{
            position: 'absolute',
            left: d.left,
            top: d.top,
            width: d.size,
            height: d.size,
            borderRadius: '9999px',
            backgroundColor: d.id % 3 === 0 ? '#F7EBD5' : '#D6AD62',
            boxShadow: '0 0 10px rgba(214, 173, 98, 0.55)',
          }}
        />
      ))}

      {burstKey > 0 && (
        <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
          {burstSparks.map((sp) => (
            <motion.span
              key={sp.id}
              initial={{ x: 0, y: 0, opacity: 1, scale: 1 }}
              animate={{ x: sp.tx, y: sp.ty, opacity: 0, scale: 0.25 }}
              transition={{ duration: 0.85, ease: [0.16, 1, 0.3, 1] }}
              style={{
                position: 'absolute',
                width: sp.size,
                height: sp.size,
                borderRadius: '9999px',
                backgroundColor: sp.gold ? '#E9CF98' : '#D9A4AC',
                boxShadow: sp.gold
                  ? '0 0 10px rgba(214,173,98,0.9)'
                  : '0 0 10px rgba(217,164,172,0.85)',
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function StaggeredHeadline({ text, className }: { text: string; className?: string }) {
  return (
    <span className={className} aria-label={text}>
      {Array.from(text).map((ch, idx) => (
        <motion.span
          key={idx}
          initial={{ opacity: 0, y: 26, filter: 'blur(8px)' }}
          animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
          transition={{ duration: 0.72, delay: idx * 0.045, ease: [0.22, 1, 0.36, 1] }}
          className="inline-block"
        >
          {ch === ' ' ? '\u00A0' : ch}
        </motion.span>
      ))}
    </span>
  );
}

export function OpeningExperience({
  receiverName,
  featuredPhotoUrl = null,
  featuredPhotoCaption = null,
  onComplete,
}: OpeningExperienceProps) {
  const { playSceneSlot, isMuted, toggleMute, setMuted, setMusicEnabled } = useMusic();
  const { reducedMotion } = useSettings();

  // Start IMMEDIATELY with the 5 → 4 → 3 → 2 → 1 Countdown!
  const [phase, setPhase] = useState<OpeningPhase>('countdown');
  const [countValue, setCountValue] = useState<number>(5);
  const [burstKey, setBurstKey] = useState<number>(1);
  // 'probing' briefly tries immediate unmuted autoplay; if browser blocks it,
  // 'needs-gesture' holds the countdown at 5 so the song & countdown start together (never muted).
  const [audioState, setAudioState] = useState<'probing' | 'playing' | 'needs-gesture'>('probing');
  const timerRef = useRef<number | null>(null);
  const startedByUserRef = useRef(false);
  const audioStarted = audioState === 'playing';

  const clearScheduled = () => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  };

  const startWithMusic = (targetPhase?: OpeningPhase) => {
    startedByUserRef.current = true;
    audioEngine.unlock();
    setMuted(false);
    setMusicEnabled(true);
    setAudioState('playing');
    const dest = targetPhase ?? phase;
    if (dest !== phase) setPhase(dest);
    if (dest === 'countdown') void playSceneSlot('countdown', { force: true, unmute: true });
    else if (dest === 'reveal-1') void playSceneSlot('reveal-happy-new-year', { force: true, unmute: true });
    else if (dest === 'reveal-2') void playSceneSlot('reveal-2027', { force: true, unmute: true });
    else if (dest === 'reveal-3') void playSceneSlot('reveal-name', { force: true, unmute: true });
    else if (dest === 'fireworks') void playSceneSlot('fireworks', { force: true, unmute: true });
  };

  // On mount, attempt unmuted autoplay immediately (also starts seamlessly on Replay or unlocked tabs).
  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const ok = await playSceneSlot('countdown', { force: true, unmute: true });
      if (cancelled || startedByUserRef.current) return;
      setAudioState(ok ? 'playing' : 'needs-gesture');
    })();
    return () => {
      cancelled = true;
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Allow Enter / Space / ArrowRight to launch countdown + song together when awaiting first gesture
  useEffect(() => {
    if (audioState !== 'needs-gesture') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onComplete();
        return;
      }
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowRight') {
        e.preventDefault();
        startWithMusic();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [audioState]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    clearScheduled();
    const speedFactor = reducedMotion ? 0.58 : 1;

    if (phase === 'countdown') {
      if (audioStarted) void playSceneSlot('countdown');
    } else if (phase === 'flash') {
      audioEngine.playZeroFlash();
      timerRef.current = window.setTimeout(() => setPhase('reveal-1'), 500);
    } else if (phase === 'reveal-1') {
      if (audioStarted) void playSceneSlot('reveal-happy-new-year');
      timerRef.current = window.setTimeout(() => setPhase('reveal-2'), 3250 * speedFactor);
    } else if (phase === 'reveal-2') {
      if (audioStarted) void playSceneSlot('reveal-2027');
      timerRef.current = window.setTimeout(
        () => setPhase(featuredPhotoUrl ? 'photo-reveal' : 'reveal-3'),
        3400 * speedFactor
      );
    } else if (phase === 'photo-reveal') {
      timerRef.current = window.setTimeout(() => setPhase('reveal-3'), 3600 * speedFactor);
    } else if (phase === 'reveal-3') {
      if (audioStarted) void playSceneSlot('reveal-name');
      timerRef.current = window.setTimeout(() => {
        setPhase('fireworks');
        if (audioStarted) void playSceneSlot('fireworks');
      }, 3600 * speedFactor);
    }

    return clearScheduled;
  }, [phase]); // eslint-disable-line react-hooks/exhaustive-deps

  // Countdown tick cadence: 5 → 4 → 3 → 2 → 1 (6.25s) + flash (0.5s) + Happy New Year (3.25s) = 10.0s exact!
  useEffect(() => {
    if (phase !== 'countdown' || audioState !== 'playing') return;
    audioEngine.playCountdownTick(countValue);
    setBurstKey((k) => k + 1);
    const t = window.setTimeout(() => {
      if (countValue > 1) {
        setCountValue((v) => v - 1);
      } else {
        setPhase('flash');
      }
    }, 1250);
    return () => window.clearTimeout(t);
  }, [phase, countValue, audioState]);

  const handleReplay = () => {
    clearScheduled();
    setCountValue(5);
    if (audioState !== 'playing') {
      startWithMusic('countdown');
      return;
    }
    setPhase('countdown');
    void playSceneSlot('countdown');
  };

  const handleSkipToFireworks = () => {
    clearScheduled();
    if (audioState !== 'playing') {
      startWithMusic('fireworks');
      return;
    }
    setPhase('fireworks');
    void playSceneSlot('fireworks');
  };

  const handleFirstInteraction = () => {
    if (audioState !== 'playing') startWithMusic();
  };

  const activeLine = COUNTDOWN_POETIC_LINES[countValue] || COUNTDOWN_POETIC_LINES[5];

  return (
    <div
      className="fixed inset-0 z-50 bg-[#060810] text-[#F7EBD5] overflow-hidden"
      onPointerDown={handleFirstInteraction}
      role="region"
      aria-label="New Year 2027 Opening"
    >
      {/* Top quiet utility bar */}
      <div className="absolute top-0 inset-x-0 z-30 flex items-center justify-between px-5 sm:px-8 pt-5">
        {audioState === 'needs-gesture' ? (
          <div className="h-8" aria-hidden="true" />
        ) : (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              if (audioState !== 'playing') startWithMusic();
              else toggleMute();
            }}
            className="rounded-full inline-flex items-center gap-2 px-4 py-1.5 border border-[#D6AD62]/35 bg-[#080A12]/65 backdrop-blur-md text-[11px] uppercase tracking-[0.18em] text-[#F7EBD5]/90 hover:border-[#D6AD62] transition-colors cursor-pointer"
          >
            {audioState === 'playing' && isMuted ? (
              <VolumeX className="w-3.5 h-3.5 text-[#D6AD62]" />
            ) : (
              <Volume2 className="w-3.5 h-3.5 text-[#D6AD62]" />
            )}
            <span>
              {audioState === 'probing' ? 'Starting Sound…' : isMuted ? 'Muted' : 'Sound On'}
            </span>
          </button>
        )}

        <div className="flex items-center gap-2">
          {phase !== 'fireworks' && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                handleSkipToFireworks();
              }}
              className="rounded-full inline-flex items-center gap-1.5 px-4 py-1.5 border border-[#F7EBD5]/20 bg-[#080A12]/60 backdrop-blur-md text-[11px] uppercase tracking-[0.18em] text-[#F7EBD5]/80 hover:text-[#F7EBD5] hover:border-[#D6AD62]/55 transition-colors cursor-pointer"
            >
              <span>Fireworks</span>
            </button>
          )}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onComplete();
            }}
            className="rounded-full inline-flex items-center gap-1.5 px-4 py-1.5 border border-[#F7EBD5]/20 bg-[#080A12]/60 backdrop-blur-md text-[11px] uppercase tracking-[0.18em] text-[#F7EBD5]/80 hover:text-[#F7EBD5] hover:border-[#D6AD62]/55 transition-colors cursor-pointer"
          >
            <SkipForward className="w-3.5 h-3.5" />
            <span>Skip</span>
          </button>
        </div>
      </div>

      {/* Fireworks Finale */}
      {phase === 'fireworks' && (
        <FireworksCanvas
          mode="finale"
          onContinue={onComplete}
          onReplay={handleReplay}
          continueLabel="Continue"
        />
      )}

      {/* Cinematic Flash at Zero */}
      <AnimatePresence>
        {phase === 'flash' && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: [0, 0.98, 0.25] }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.55, ease: 'easeOut' }}
            className="fixed inset-0 z-40 pointer-events-none"
            style={{
              background:
                'radial-gradient(circle at center, #FFF9E8 0%, #E9CF98 34%, rgba(6,8,16,0.92) 94%)',
            }}
          />
        )}
      </AnimatePresence>

      {/* Main Opening Stage: Countdown FIRST → Three Cinematic Reveals */}
      {phase !== 'fireworks' && (
        <div className="relative h-full w-full flex flex-col items-center justify-center px-6">
          {/* Anamorphic horizontal gold lens flare line */}
          <motion.div
            aria-hidden="true"
            animate={{
              opacity: phase === 'countdown' ? [0.22, 0.55, 0.22] : 0.42,
              scaleX: phase === 'reveal-2' ? 1.25 : 1,
            }}
            transition={{ duration: 1.4, ease: 'easeInOut' }}
            className="pointer-events-none absolute inset-x-0 top-1/2 h-[2px] -translate-y-1/2"
            style={{
              background:
                'linear-gradient(90deg, transparent 5%, rgba(214,173,98,0.18) 28%, rgba(255,244,214,0.65) 50%, rgba(214,173,98,0.18) 72%, transparent 95%)',
              filter: 'blur(1px)',
            }}
          />

          {/* Ambient breathing halo */}
          <motion.div
            aria-hidden="true"
            animate={{
              opacity: phase === 'reveal-2' ? 0.48 : phase === 'countdown' ? 0.4 : 0.26,
              scale: phase === 'countdown' ? [0.95, 1.18, 1] : 1,
            }}
            transition={{ duration: 1.1, ease: 'easeInOut' }}
            className="pointer-events-none absolute w-[640px] h-[640px] rounded-full"
            style={{
              background:
                'radial-gradient(circle, rgba(214,173,98,0.28) 0%, rgba(84,43,61,0.18) 46%, rgba(6,8,16,0) 74%)',
            }}
          />

          <DustParticles
            intensity={phase === 'reveal-2' ? 1.5 : phase === 'countdown' ? 1.35 : 0.9}
            burstKey={phase === 'countdown' && audioState === 'playing' ? burstKey : 0}
          />

          <AnimatePresence mode="wait">
            {/* 0. Browser autoplay-policy gate: holds countdown at 5 until gesture so sound & 5-4-3-2-1 start together */}
            {phase === 'countdown' && audioState === 'needs-gesture' && (
              <motion.div
                key="start-gate"
                initial={{ opacity: 0, scale: 0.94, filter: 'blur(6px)' }}
                animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
                exit={{ opacity: 0, scale: 1.08, filter: 'blur(8px)' }}
                transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                className="relative flex flex-col items-center justify-center text-center max-w-md px-4"
              >
                <p className="text-[11px] uppercase tracking-[0.34em] text-[#D6AD62] mb-4">
                  {receiverName ? `Just for ${receiverName}` : 'A Letter to 2027'}
                </p>
                <h2
                  className="font-engraved gold-shimmer-text text-7xl sm:text-8xl leading-none font-medium tracking-[0.12em] mb-8"
                  style={{ filter: 'drop-shadow(0 0 40px rgba(214, 173, 98, 0.42))' }}
                >
                  2027
                </h2>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    startWithMusic();
                  }}
                  className="btn-gold-foil rounded-full inline-flex items-center gap-2.5 px-8 py-3.5 text-xs font-medium uppercase tracking-[0.22em] shadow-[0_0_40px_rgba(214,173,98,0.28)] cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>Start with Music</span>
                </button>
                <p className="mt-5 text-[11px] tracking-[0.12em] text-[#F7EBD5]/50">
                  Tap anywhere or press Enter to start the countdown and song together.
                </p>
              </motion.div>
            )}

            {/* 1. COUNTDOWN FIRST: 5 → 4 → 3 → 2 → 1 with Astrolabe Clockwork Ring & "Year As It Was" poetic lines */}
            {phase === 'countdown' && audioState === 'playing' && (
              <motion.div
                key={`count-${countValue}`}
                initial={{ opacity: 0, scale: 0.72, filter: 'blur(8px)' }}
                animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
                exit={{ opacity: 0, scale: 1.34, filter: 'blur(6px)' }}
                transition={{ duration: 0.72, ease: [0.16, 1, 0.3, 1] }}
                className="relative flex flex-col items-center justify-center text-center"
              >
                <p className="text-[11px] uppercase tracking-[0.38em] text-[#D6AD62] mb-6">
                  {activeLine.tag}
                </p>

                {/* Rotating Golden Astrolabe Ring around Digit */}
                <div className="relative w-60 h-60 sm:w-80 sm:h-80 flex items-center justify-center">
                  <motion.svg
                    viewBox="0 0 240 240"
                    className="absolute inset-0 w-full h-full"
                    initial={{ rotate: -18 }}
                    animate={{ rotate: 18 }}
                    transition={{ duration: 1.25, ease: 'linear' }}
                    aria-hidden="true"
                  >
                    <circle
                      cx="120"
                      cy="120"
                      r="108"
                      fill="none"
                      stroke="rgba(214,173,98,0.22)"
                      strokeWidth="1"
                      strokeDasharray="4 6"
                    />
                    <motion.circle
                      cx="120"
                      cy="120"
                      r="96"
                      fill="none"
                      stroke="url(#ringGold)"
                      strokeWidth="2.4"
                      strokeLinecap="round"
                      strokeDasharray="603"
                      initial={{ strokeDashoffset: 603 }}
                      animate={{ strokeDashoffset: 0 }}
                      transition={{ duration: 1.18, ease: 'easeInOut' }}
                      transform="rotate(-90 120 120)"
                    />
                    <defs>
                      <linearGradient id="ringGold" x1="0" y1="0" x2="1" y2="1">
                        <stop offset="0%" stopColor="#B58A42" />
                        <stop offset="50%" stopColor="#FFF2CE" />
                        <stop offset="100%" stopColor="#D9A4AC" />
                      </linearGradient>
                    </defs>
                  </motion.svg>

                  {/* Dual expanding shockwaves */}
                  <motion.span
                    aria-hidden="true"
                    initial={{ scale: 0.65, opacity: 0.72 }}
                    animate={{ scale: 2.05, opacity: 0 }}
                    transition={{ duration: 1.1, ease: 'easeOut' }}
                    className="pointer-events-none absolute inset-4 rounded-full border border-[#D6AD62]/55"
                  />

                  <span
                    className="font-engraved gold-shimmer-text text-[128px] sm:text-[176px] leading-none font-medium"
                    style={{ filter: 'drop-shadow(0 0 46px rgba(214, 173, 98, 0.5))' }}
                  >
                    {countValue}
                  </span>
                </div>

                {/* Original poetic "Year As It Was" theme line */}
                <motion.p
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.16, duration: 0.65 }}
                  className="mt-7 max-w-lg font-editorial italic text-2xl sm:text-3xl text-[#F7EBD5]/90 leading-snug drop-shadow-[0_4px_18px_rgba(0,0,0,0.85)]"
                >
                  “{activeLine.line}”
                </motion.p>
              </motion.div>
            )}

            {/* 2. REVEAL 1: Happy New Year */}
            {phase === 'reveal-1' && (
              <motion.div
                key="reveal-1"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0, y: -16, filter: 'blur(6px)' }}
                transition={{ duration: 0.85 }}
                className="relative text-center max-w-4xl"
              >
                <p className="text-[11px] uppercase tracking-[0.34em] text-[#D6AD62]/85 mb-6">
                  January 1, 2027
                </p>
                <h1 className="font-editorial text-5xl sm:text-7xl md:text-8xl font-light tracking-[0.05em] text-[#F7EBD5] drop-shadow-[0_0_44px_rgba(214,173,98,0.38)]">
                  <StaggeredHeadline text="Happy New Year" />
                </h1>
                <motion.div
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: 1 }}
                  transition={{ delay: 0.65, duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
                  className="gilt-rule mx-auto mt-8 w-44 origin-center"
                />
              </motion.div>
            )}

            {/* 3. REVEAL 2: 2027 */}
            {phase === 'reveal-2' && (
              <motion.div
                key="reveal-2"
                initial={{ opacity: 0, scale: 0.8, filter: 'blur(12px)' }}
                animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
                exit={{ opacity: 0, scale: 1.12, filter: 'blur(8px)' }}
                transition={{ duration: 1.25, ease: [0.16, 1, 0.3, 1] }}
                className="relative text-center"
              >
                <div className="relative inline-block overflow-hidden px-6">
                  <h2
                    className="font-engraved gold-shimmer-text text-[22vw] sm:text-[184px] md:text-[230px] leading-none font-medium tracking-[0.14em]"
                    style={{ filter: 'drop-shadow(0 0 54px rgba(214, 173, 98, 0.45))' }}
                  >
                    2027
                  </h2>
                  <motion.span
                    aria-hidden="true"
                    initial={{ x: '-140%' }}
                    animate={{ x: '220%' }}
                    transition={{ duration: 1.75, delay: 0.25, ease: [0.22, 1, 0.36, 1] }}
                    className="pointer-events-none absolute inset-y-0 w-1/3 skew-x-[-20deg]"
                    style={{
                      background:
                        'linear-gradient(90deg, transparent, rgba(255,250,232,0.52), transparent)',
                    }}
                  />
                </div>
                <motion.p
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.65, duration: 0.9 }}
                  className="mt-5 text-xs uppercase tracking-[0.32em] text-[#D6AD62]/85"
                >
                  A Fresh Start
                </motion.p>
              </motion.div>
            )}

            {/* 3B. FEATURED PHOTO REVEAL — right after "2027" */}
            {phase === 'photo-reveal' && featuredPhotoUrl && (
              <motion.div
                key="photo-reveal"
                initial={{ opacity: 0, scale: 0.88, y: 24, filter: 'blur(8px)' }}
                animate={{ opacity: 1, scale: 1, y: 0, filter: 'blur(0px)' }}
                exit={{ opacity: 0, scale: 1.06, y: -18, filter: 'blur(6px)' }}
                transition={{ duration: 1.05, ease: [0.16, 1, 0.3, 1] }}
                className="relative flex flex-col items-center text-center px-4"
              >
                <p className="font-engraved gold-shimmer-text text-3xl sm:text-4xl tracking-[0.22em] mb-5">
                  2027
                </p>
                <div className="relative bg-[#FAF4E8] p-3 pb-10 sm:p-4 sm:pb-12 border border-[#D6AD62]/70 shadow-[0_36px_95px_rgba(0,0,0,0.78)] max-w-[300px] sm:max-w-[360px] w-full -rotate-1">
                  <div className="relative aspect-[4/5] w-full overflow-hidden bg-[#0E1320]">
                    <motion.img
                      src={featuredPhotoUrl}
                      alt={featuredPhotoCaption || receiverName || 'Featured memory'}
                      initial={{ scale: 1.08 }}
                      animate={{ scale: 1 }}
                      transition={{ duration: 3.4, ease: 'easeOut' }}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <p className="mt-3 font-handwritten text-2xl sm:text-[26px] text-[#35271A] leading-tight">
                    {featuredPhotoCaption || (receiverName ? `Here is to you, ${receiverName}` : 'One memory kept for 2027')}
                  </p>
                </div>
              </motion.div>
            )}

            {/* 4. REVEAL 3: Personalized Name or General Greeting */}
            {phase === 'reveal-3' && (
              <motion.div
                key="reveal-3"
                initial={{ opacity: 0, y: 22, filter: 'blur(8px)' }}
                animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                exit={{ opacity: 0, y: -12, filter: 'blur(6px)' }}
                transition={{ duration: 1.15, ease: [0.22, 1, 0.36, 1] }}
                className="relative text-center max-w-2xl"
              >
                <p className="text-[11px] uppercase tracking-[0.3em] text-[#D9A4AC]/90 mb-5">
                  {receiverName ? 'Just For You' : 'A Letter To 2027'}
                </p>
                <h2 className="font-editorial italic text-5xl sm:text-7xl md:text-8xl font-normal text-[#F7EBD5] tracking-wide drop-shadow-[0_0_32px_rgba(214,173,98,0.3)]">
                  {receiverName || 'Happy New Year'}
                </h2>
                <motion.p
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.55, duration: 0.9 }}
                  className="mt-6 font-editorial text-xl sm:text-2xl text-[#D6AD62]/92 tracking-wide"
                >
                  {receiverName
                    ? 'I made this little surprise for you.'
                    : 'Wishing you a really good year.'}
                </motion.p>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Bottom Step Progress Bar (Countdown → Reveal 1 → Reveal 2 → Reveal 3) */}
          <div className="absolute bottom-8 inset-x-0 flex flex-col items-center gap-3 px-4">
            <div className="flex items-center gap-2">
              {(
                featuredPhotoUrl
                  ? (['countdown', 'reveal-1', 'reveal-2', 'photo-reveal', 'reveal-3'] as OpeningPhase[])
                  : (['countdown', 'reveal-1', 'reveal-2', 'reveal-3'] as OpeningPhase[])
              ).map((step) => {
                const active = phase === step;
                return (
                  <button
                    key={step}
                    type="button"
                    aria-label={`Jump to ${step}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      if (step === 'countdown') setCountValue(5);
                      if (audioState !== 'playing') {
                        startWithMusic(step);
                      } else {
                        setPhase(step);
                      }
                    }}
                    className="py-3 px-1 cursor-pointer group"
                  >
                    <span
                      className={`block h-[2.5px] rounded-full transition-all ${
                        active ? 'w-11 bg-[#D6AD62]' : 'w-5 bg-[#F7EBD5]/28 group-hover:bg-[#D6AD62]/65'
                      }`}
                    />
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-4">
              {audioState === 'playing' && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleReplay();
                  }}
                  className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.2em] text-[#F7EBD5]/55 hover:text-[#D6AD62] transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Replay Countdown</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
