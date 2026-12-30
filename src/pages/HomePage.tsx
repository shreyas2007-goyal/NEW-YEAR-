import { useEffect, useRef, useState } from 'react';
import { motion, useScroll, useSpring, useTransform } from 'framer-motion';
import {
  ArrowRight,
  Sparkles,
  PenLine,
  Music2,
  RotateCcw,
  BookOpen,
  Play,
  Pause,
  Mic,
  Lock,
} from 'lucide-react';
import type { LetterCategoryId, PageRoute } from '../types';
import { LETTER_CATEGORIES, SAMPLE_LETTERS } from '../data/sampleLetters';
import { LETTER_THEMES } from '../data/themes';
import { FireworksCanvas } from '../components/cinema/FireworksCanvas';
import { AudioBars } from '../components/ui/AudioBars';
import {
  ScrollDepthBand,
  ScrollDepthCompass,
  Tilt3DCard,
  type ChapterMark,
} from '../components/cinema/Scroll3D';
import { useMusic } from '../audio/MusicContext';
import { useSettings } from '../context/SettingsContext';

interface HomePageProps {
  receiverName: string | null;
  onNavigate: (route: PageRoute) => void;
  onOpenSampleCategory: (category: LetterCategoryId) => void;
  onReplayIntro: () => void;
}

const CHAPTERS: ChapterMark[] = [
  { id: 'ch-portal', num: '00', label: 'Portal' },
  { id: 'ch-passage', num: '01', label: '2027' },
  { id: 'ch-letters', num: '02', label: 'Letters' },
  { id: 'ch-music', num: '03', label: 'Music' },
  { id: 'ch-private', num: '04', label: 'Private QR' },
  { id: 'ch-explore', num: '05', label: 'Explore' },
];

export function HomePage({
  receiverName,
  onNavigate,
  onOpenSampleCategory,
  onReplayIntro,
}: HomePageProps) {
  const [hoveredCat, setHoveredCat] = useState<LetterCategoryId | null>(null);
  const [activeChapter, setActiveChapter] = useState<string>('ch-portal');
  const { currentTrack, isPlaying, selectAndPlay, togglePlay } = useMusic();
  const { reducedMotion } = useSettings();

  // Refs for scroll-pinned 3D chapters
  const heroRef = useRef<HTMLElement | null>(null);
  const passageRef = useRef<HTMLElement | null>(null);
  const privateRef = useRef<HTMLElement | null>(null);

  // Track active chapter cleanly for the right-edge 3D compass
  useEffect(() => {
    const els = CHAPTERS.map((c) => document.getElementById(c.id)).filter(
      (el): el is HTMLElement => Boolean(el)
    );
    if (els.length === 0) return;

    const io = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible[0]?.target.id) {
          setActiveChapter(visible[0].target.id);
        }
      },
      { threshold: [0.2, 0.45, 0.7] }
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

  // -------------------------------------------------------------------
  // Chapter 00: Hero 3D Portal Dive
  // -------------------------------------------------------------------
  const heroScroll = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  });
  const heroProg = useSpring(heroScroll.scrollYProgress, {
    stiffness: 110,
    damping: 26,
    restDelta: 0.001,
  });
  const heroTitleScale = useTransform(heroProg, [0, 0.75], [1, 1.42]);
  const heroTitleY = useTransform(heroProg, [0, 0.8], [0, -70]);
  const heroTitleRx = useTransform(heroProg, [0, 0.8], [0, 22]);
  const heroTitleOpacity = useTransform(heroProg, [0, 0.55, 0.82], [1, 0.9, 0]);
  const heroCueOpacity = useTransform(heroProg, [0, 0.25], [1, 0]);

  // -------------------------------------------------------------------
  // Chapter 01: Sticky 3D "2026 → 2027" Flip Passage
  // -------------------------------------------------------------------
  const passageScroll = useScroll({
    target: passageRef,
    offset: ['start start', 'end end'],
  });
  const passProg = useSpring(passageScroll.scrollYProgress, {
    stiffness: 105,
    damping: 26,
    restDelta: 0.001,
  });
  const y26Scale = useTransform(passProg, [0, 0.42], [1, 0.58]);
  const y26Rx = useTransform(passProg, [0, 0.44], [0, 82]);
  const y26Y = useTransform(passProg, [0, 0.44], [0, -110]);
  const y26Opacity = useTransform(passProg, [0, 0.24, 0.46], [0.92, 0.75, 0]);

  const y27Scale = useTransform(passProg, [0.3, 0.68, 1], [0.54, 1.04, 1.24]);
  const y27Rx = useTransform(passProg, [0.3, 0.65], [-76, 0]);
  const y27Y = useTransform(passProg, [0.3, 0.65, 1], [120, 0, -34]);
  const y27Opacity = useTransform(passProg, [0.28, 0.52, 0.88, 1], [0, 1, 1, 0.28]);

  const note1Y = useTransform(passProg, [0.1, 0.5, 0.9], [90, 0, -130]);
  const note1Op = useTransform(passProg, [0.1, 0.28, 0.58, 0.78], [0, 1, 1, 0]);
  const note2Y = useTransform(passProg, [0.28, 0.66, 1], [120, 0, -110]);
  const note2Op = useTransform(passProg, [0.28, 0.46, 0.76, 0.95], [0, 1, 1, 0]);
  const note3Y = useTransform(passProg, [0.46, 0.84, 1], [110, 0, -60]);
  const note3Op = useTransform(passProg, [0.46, 0.65, 0.95], [0, 1, 1]);

  // -------------------------------------------------------------------
  // Chapter 04: Sticky 3D Fanned Polaroids + Emerging Private QR Card
  // -------------------------------------------------------------------
  const privateScroll = useScroll({
    target: privateRef,
    offset: ['start start', 'end end'],
  });
  const privProg = useSpring(privateScroll.scrollYProgress, {
    stiffness: 110,
    damping: 26,
    restDelta: 0.001,
  });
  const cardLeftX = useTransform(privProg, [0, 0.7], [-24, -142]);
  const cardLeftY = useTransform(privProg, [0, 0.7], [16, -24]);
  const cardLeftRotZ = useTransform(privProg, [0, 0.7], [-4, -16]);
  const cardLeftRotY = useTransform(privProg, [0, 0.7], [6, 26]);

  const cardRightX = useTransform(privProg, [0, 0.7], [24, 146]);
  const cardRightY = useTransform(privProg, [0, 0.7], [28, -8]);
  const cardRightRotZ = useTransform(privProg, [0, 0.7], [5, 16]);
  const cardRightRotY = useTransform(privProg, [0, 0.7], [-6, -26]);

  const qrScale = useTransform(privProg, [0.08, 0.55, 1], [0.76, 1.04, 1.08]);
  const qrY = useTransform(privProg, [0.08, 0.55], [48, -10]);
  const qrRx = useTransform(privProg, [0.08, 0.55], [22, 0]);
  const qrOpacity = useTransform(privProg, [0.06, 0.35, 1], [0.45, 1, 1]);

  return (
    <div className="relative">
      <ScrollDepthCompass chapters={CHAPTERS} activeId={activeChapter} />

      {/* =================================================================
          CHAPTER 00: Full-Screen 3D Astrolabe Portal + Interactive Fireworks
          ================================================================= */}
      <section
        id="ch-portal"
        ref={heroRef}
        className={`relative -mt-[68px] ${reducedMotion ? 'h-[100svh]' : 'h-[150svh]'}`}
      >
        <div
          className="sticky top-0 h-[100svh] min-h-[600px] overflow-hidden scene-3d-root"
        >
          {/* Transparent fireworks sit above the live 3D spinning gold portal */}
          <FireworksCanvas mode="interactive" showControls transparent />

          {/* Headline dives forward in 3D space as you scroll */}
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-5 sm:px-6 text-center z-10 pt-16 pb-[176px] sm:pt-0 sm:pb-40">
            <motion.div
              style={
                reducedMotion
                  ? undefined
                  : {
                      scale: heroTitleScale,
                      y: heroTitleY,
                      rotateX: heroTitleRx,
                      opacity: heroTitleOpacity,
                      transformStyle: 'preserve-3d',
                    }
              }
              className="flex flex-col items-center will-change-transform"
            >
              <motion.div
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.9 }}
                className="inline-flex items-center gap-2 rounded-full border border-[#D6AD62]/45 bg-[#060810]/55 backdrop-blur-md px-3.5 sm:px-4 py-1 sm:py-1.5 text-[10px] uppercase tracking-[0.26em] sm:tracking-[0.3em] text-[#E9CF98]"
              >
                <Sparkles className="w-3 h-3 text-[#D6AD62]" />
                <span>
                  {receiverName ? `For ${receiverName}` : 'Happy New Year 2027'}
                </span>
              </motion.div>

              <motion.h1
                initial={{ opacity: 0, y: 20, filter: 'blur(6px)' }}
                animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                transition={{ duration: 1.05, delay: 0.14, ease: [0.22, 1, 0.36, 1] }}
                className="mt-4 sm:mt-6 font-editorial text-[46px] sm:text-8xl md:text-[110px] leading-[0.94] font-light tracking-tight drop-shadow-[0_14px_42px_rgba(6,8,16,0.92)]"
              >
                <span className="text-[#F7EBD5]">2027</span>{' '}
                <span className="italic gold-shimmer-text">is yours</span>
                <br />
                <span className="text-[#F7EBD5]">to write.</span>
              </motion.h1>

              <motion.p
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.9, delay: 0.38 }}
                className="mt-4 sm:mt-6 max-w-xs sm:max-w-lg font-editorial italic text-lg sm:text-2xl text-[#F7EBD5]/85 drop-shadow-[0_4px_20px_rgba(6,8,16,0.95)]"
              >
                Tap anywhere for fireworks. Scroll to fly into 2027.
              </motion.p>

              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.85, delay: 0.56 }}
                className="pointer-events-auto mt-6 sm:mt-9 flex flex-wrap items-center justify-center gap-2.5 sm:gap-3.5"
              >
                <button
                  type="button"
                  onClick={() => onNavigate('create')}
                  className="btn-gold-foil rounded-full inline-flex items-center gap-2 px-6 py-3 sm:px-7 sm:py-3.5 text-[11px] sm:text-xs font-medium uppercase tracking-[0.2em] sm:tracking-[0.22em] cursor-pointer"
                >
                  <PenLine className="w-3.5 h-3.5" />
                  <span>Write a Letter</span>
                </button>
                <button
                  type="button"
                  onClick={onReplayIntro}
                  className="rounded-full inline-flex items-center gap-2 px-5 py-3 sm:px-6 sm:py-3.5 border border-[#D6AD62]/45 bg-[#060810]/60 backdrop-blur-md text-[11px] sm:text-xs uppercase tracking-[0.18em] sm:tracking-[0.2em] text-[#F7EBD5] hover:bg-[#D6AD62]/15 transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5 text-[#D6AD62]" />
                  <span>Replay Intro</span>
                </button>
              </motion.div>

              {/* Scroll Depth Cue cleanly placed beneath CTAs — hidden on very short phones to avoid clutter */}
              {!reducedMotion && (
                <motion.div
                  style={{ opacity: heroCueOpacity }}
                  className="hidden sm:flex mt-8 flex-col items-center gap-2"
                >
                  <span className="text-[10px] uppercase tracking-[0.32em] text-[#E9CF98]/80">
                    Scroll to Enter 2027
                  </span>
                  <span className="block w-px h-9 bg-gradient-to-b from-[#D6AD62] to-transparent scroll-line-pulse" />
                </motion.div>
              )}
            </motion.div>
          </div>
        </div>
      </section>

      {/* =================================================================
          CHAPTER 01: Sticky 3D "2026 → 2027" Flip Passage
          ================================================================= */}
      <section
        id="ch-passage"
        ref={passageRef}
        className={`relative ${reducedMotion ? 'py-24' : 'h-[190svh]'}`}
      >
        <div
          className={`${
            reducedMotion
              ? 'mx-auto max-w-5xl px-6 text-center'
              : 'sticky top-0 h-[100svh] flex flex-col items-center justify-center px-5 sm:px-6 pt-16 pb-20 sm:pt-0 sm:pb-0 overflow-hidden scene-3d-root'
          }`}
        >
          <p className="text-[11px] uppercase tracking-[0.34em] text-[#D6AD62]/90 mb-3 sm:mb-4 z-10">
            Midnight Passage
          </p>

          {/* 3D Flip Stage: 2026 leans back into shadow, 2027 rises forward in gold */}
          <div className="relative flex items-center justify-center w-full max-w-4xl h-32 sm:h-60 preserve-3d">
            {!reducedMotion && (
              <motion.span
                style={{
                  scale: y26Scale,
                  rotateX: y26Rx,
                  y: y26Y,
                  opacity: y26Opacity,
                  transformOrigin: 'center bottom',
                }}
                className="absolute font-engraved text-[22vw] sm:text-[172px] md:text-[210px] leading-none font-medium tracking-[0.14em] text-[#F7EBD5]/35 select-none will-change-transform"
              >
                2026
              </motion.span>
            )}

            <motion.h2
              style={
                reducedMotion
                  ? undefined
                  : {
                      scale: y27Scale,
                      rotateX: y27Rx,
                      y: y27Y,
                      opacity: y27Opacity,
                      transformOrigin: 'center top',
                      filter: 'drop-shadow(0 0 54px rgba(214, 173, 98, 0.42))',
                    }
              }
              className="font-engraved gold-shimmer-text text-[22vw] sm:text-[176px] md:text-[220px] leading-none font-medium tracking-[0.14em] select-none will-change-transform"
            >
              2027
            </motion.h2>
          </div>

          {/* Floating depth-layered story notes: single crisp morphing slot on mobile, 3-up parallax deck on desktop */}
          <div className="relative w-full max-w-5xl mt-6 sm:mt-10 min-h-[144px] md:min-h-0 md:grid md:grid-cols-3 md:gap-5 z-10">
            {[
              {
                tag: '01 · Remember',
                text: 'Keep the laughs, the late calls, and the nights that stayed with you.',
                style: reducedMotion ? undefined : { y: note1Y, opacity: note1Op },
                z: 'pop-z-sm',
              },
              {
                tag: '02 · Let Go',
                text: 'Leave behind the stress, the awkward silences, and things you outgrew.',
                style: reducedMotion ? undefined : { y: note2Y, opacity: note2Op },
                z: 'pop-z-md',
              },
              {
                tag: '03 · Send It',
                text: 'Say the one honest thing you meant to tell someone all year.',
                style: reducedMotion ? undefined : { y: note3Y, opacity: note3Op },
                z: 'pop-z-lg',
              },
            ].map((item) => (
              <motion.div
                key={item.tag}
                style={item.style}
                className={`velvet-surface rounded-3xl p-5 sm:p-6 text-left will-change-transform ${
                  reducedMotion ? 'mb-3 md:mb-0' : 'absolute inset-x-0 top-0 md:static'
                } ${item.z}`}
              >
                <p className="text-[10px] font-mono uppercase tracking-[0.26em] text-[#D6AD62]">
                  {item.tag}
                </p>
                <p className="mt-2 font-editorial italic text-xl sm:text-2xl text-[#F7EBD5]/94 leading-snug">
                  {item.text}
                </p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* =================================================================
          CHAPTER 02: 3D Tilted Sample Letters Deck
          ================================================================= */}
      <section
        id="ch-letters"
        className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-24 sm:py-32 relative z-10"
      >
        <ScrollDepthBand tiltFrom={16} yFrom={56} scaleFrom={0.94}>
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-12 border-b border-[#D6AD62]/22">
            <div className="max-w-xl">
              <p className="text-[11px] uppercase tracking-[0.3em] text-[#D6AD62] mb-3">
                Five Sample Letters
              </p>
              <h2 className="font-editorial text-4xl sm:text-6xl font-light text-[#F7EBD5] leading-[1.05]">
                Things we forget to say{' '}
                <span className="italic text-[#E9CF98]">during the year.</span>
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('explore')}
              className="rounded-full inline-flex items-center gap-2 px-5 py-2.5 border border-[#D6AD62]/45 bg-[#080A12]/55 backdrop-blur-md text-xs uppercase tracking-[0.2em] text-[#D6AD62] hover:bg-[#D6AD62] hover:text-[#080A12] transition-colors cursor-pointer shrink-0"
            >
              <span>See All Five</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </ScrollDepthBand>

        <div className="mt-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {LETTER_CATEGORIES.map((cat, idx) => {
            const sample = SAMPLE_LETTERS.find((l) => l.category === cat.id)!;
            const theme = LETTER_THEMES[sample.themeId];
            const isHot = hoveredCat === cat.id;

            return (
              <ScrollDepthBand
                key={cat.id}
                tiltFrom={22}
                tiltTo={-6}
                yFrom={64 + (idx % 3) * 20}
                scaleFrom={0.9}
                className={idx === 0 ? 'md:col-span-2 lg:col-span-2' : ''}
              >
                <Tilt3DCard
                  maxTilt={11}
                  onMouseEnter={() => setHoveredCat(cat.id)}
                  onMouseLeave={() => setHoveredCat(null)}
                  onClick={() => onOpenSampleCategory(cat.id)}
                  className="group velvet-surface rounded-3xl p-7 flex flex-col justify-between gap-8 cursor-pointer hover:border-[#D6AD62]/55 transition-colors"
                >
                  <div className="flex items-start justify-between gap-4 preserve-3d">
                    <div className="pop-z-sm">
                      <span className="text-[10px] font-mono tracking-[0.24em] text-[#D6AD62]">
                        0{idx + 1} · {theme.name.toUpperCase()}
                      </span>
                      <h3 className="mt-2 font-editorial text-3xl sm:text-4xl font-light text-[#F7EBD5] group-hover:text-[#E9CF98] transition-colors">
                        {cat.label}
                      </h3>
                      <p className="mt-2 text-sm text-[#F7EBD5]/70 max-w-md leading-relaxed">
                        {cat.subtitle}
                      </p>
                    </div>

                    {/* Floating miniature wax-sealed envelope lifted in 3D space */}
                    <div
                      className="hidden sm:flex relative w-18 h-12 rounded-md border shrink-0 items-center justify-center transition-transform duration-500 shadow-[0_20px_38px_rgba(0,0,0,0.55)]"
                      style={{
                        backgroundColor: theme.envelopeFront,
                        borderColor: theme.envelopeBorder,
                        transform: isHot
                          ? 'translateZ(58px) translateY(-6px) rotate(-6deg) scale(1.12)'
                          : 'translateZ(30px) rotate(3deg)',
                      }}
                    >
                      <span
                        className="w-4 h-4 rounded-full shadow-md"
                        style={{ backgroundColor: theme.waxPrimary }}
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-3 pt-4 border-t border-[#F7EBD5]/12 preserve-3d pop-z-sm">
                    <span className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.16em] text-[#F7EBD5]/62">
                      <Mic className="w-3.5 h-3.5 text-[#D6AD62]" /> Voice read-aloud
                    </span>
                    <span className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.18em] text-[#D6AD62] group-hover:translate-x-1 transition-transform">
                      Open <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </Tilt3DCard>
              </ScrollDepthBand>
            );
          })}
        </div>
      </section>

      {/* =================================================================
          CHAPTER 03: 3D Floating Vinyl & Music Showcase
          ================================================================= */}
      <section
        id="ch-music"
        className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-20 sm:py-28 relative z-10"
      >
        <ScrollDepthBand tiltFrom={18} tiltTo={-10} yFrom={80} scaleFrom={0.9}>
          <Tilt3DCard maxTilt={5} glare={false}>
            <div className="velvet-surface rounded-[34px] p-8 sm:p-12 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center preserve-3d">
              <div className="lg:col-span-5 flex items-center justify-center preserve-3d">
                <div className="relative w-60 h-60 sm:w-72 sm:h-72 pop-z-lg">
                  {/* Concentric 3D pulsing soundwave rings */}
                  <span
                    aria-hidden="true"
                    className={`pointer-events-none absolute -inset-4 rounded-full border border-[#D6AD62]/22 ${
                      isPlaying ? 'animate-ping' : ''
                    }`}
                    style={{ animationDuration: '3.2s' }}
                  />
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute -inset-8 rounded-full border border-[#D9A4AC]/15"
                  />

                  <div
                    className={`w-full h-full rounded-full border border-[#D6AD62]/50 shadow-[0_38px_80px_rgba(0,0,0,0.78)] flex items-center justify-center ${
                      isPlaying ? 'vinyl-spin' : 'vinyl-paused'
                    }`}
                    style={{
                      background:
                        'repeating-radial-gradient(circle at center, #090A0F 0px, #090A0F 4px, #161A28 5px, #0B0D14 8px)',
                    }}
                  >
                    <div className="w-24 h-24 rounded-full border-2 border-[#D6AD62]/75 bg-gradient-to-br from-[#542B3D] via-[#1B1320] to-[#0B0E17] flex flex-col items-center justify-center">
                      <span className="font-engraved text-xs tracking-[0.18em] text-[#E9CF98]">
                        2027
                      </span>
                      <span className="w-3.5 h-3.5 rounded-full bg-[#060810] border border-[#D6AD62] mt-1.5" />
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      if (currentTrack) void togglePlay();
                      else void selectAndPlay('lib-vadodora-chill', { force: true });
                    }}
                    aria-label={isPlaying ? 'Pause music' : 'Play music'}
                    className="btn-gold-foil w-14 h-14 rounded-full absolute bottom-1 right-1 flex items-center justify-center cursor-pointer"
                  >
                    {isPlaying ? (
                      <Pause className="w-5 h-5" />
                    ) : (
                      <Play className="w-5 h-5 ml-0.5" />
                    )}
                  </button>
                </div>
              </div>

              <div className="lg:col-span-7 space-y-5 text-center lg:text-left pop-z-sm">
                <div className="inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.28em] text-[#D6AD62]">
                  <AudioBars active={isPlaying} color="#D6AD62" size="sm" />
                  <span>28 Instrumental Tunes</span>
                </div>
                <h2 className="font-editorial text-4xl sm:text-5xl font-light text-[#F7EBD5] leading-tight">
                  Pick a tune that matches the mood.
                </h2>
                <p className="text-sm sm:text-base text-[#F7EBD5]/74 leading-relaxed max-w-xl mx-auto lg:mx-0">
                  Sitar, flute, piano, harp, and upbeat tracks built right in. Or upload your own MP3 and attach it straight to your letter.
                </p>
                <div className="flex flex-wrap items-center justify-center lg:justify-start gap-3 pt-2">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      void selectAndPlay('lib-vadodora-chill', { force: true });
                    }}
                    className="btn-gold-foil rounded-full px-6 py-3 text-xs font-medium uppercase tracking-[0.2em] cursor-pointer"
                  >
                    Play Sitar &amp; Flute
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onNavigate('music');
                    }}
                    className="rounded-full px-6 py-3 border border-[#D6AD62]/45 bg-[#080A12]/55 text-xs uppercase tracking-[0.2em] text-[#F7EBD5] hover:bg-[#D6AD62]/15 cursor-pointer"
                  >
                    All Music
                  </button>
                </div>
              </div>
            </div>
          </Tilt3DCard>
        </ScrollDepthBand>
      </section>

      {/* =================================================================
          CHAPTER 04: Sticky 3D Fanned Polaroids + Emerging Private QR Card
          ================================================================= */}
      <section
        id="ch-private"
        ref={privateRef}
        className={`relative z-10 ${reducedMotion ? 'py-20' : 'py-20 lg:py-0 lg:h-[165svh]'}`}
      >
        <div
          className={`${
            reducedMotion
              ? 'mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-14 items-center'
              : 'lg:sticky lg:top-0 lg:h-[100svh] flex items-center px-4 sm:px-6 lg:px-8 overflow-x-clip scene-3d-root'
          }`}
        >
          <div className="mx-auto max-w-6xl w-full grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <div className="lg:col-span-5 space-y-5 text-center lg:text-left rounded-3xl bg-[#060810]/52 backdrop-blur-[2px] p-5 sm:p-0 sm:bg-transparent sm:backdrop-blur-none">
              <p className="text-[11px] uppercase tracking-[0.3em] text-[#D9A4AC]">
                Just For Them
              </p>
              <h2 className="font-editorial text-4xl sm:text-6xl font-light text-[#F7EBD5] leading-[1.05]">
                A link and QR code{' '}
                <span className="italic text-[#D9A4AC]">only they</span> can open.
              </h2>
              <p className="text-sm sm:text-base text-[#F7EBD5]/74 leading-relaxed max-w-md mx-auto lg:mx-0">
                Add your message, photos, a 5-photo scrapbook, and a voice note or song. Share the link or QR card. It asks for their name before opening so nobody else sees it.
              </p>
              <div className="flex flex-wrap justify-center lg:justify-start gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => onNavigate('create')}
                  className="btn-gold-foil rounded-full inline-flex items-center gap-2 px-6 py-3.5 text-xs font-medium uppercase tracking-[0.22em] cursor-pointer"
                >
                  <span>Create Your Letter</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('gallery')}
                  className="rounded-full px-6 py-3.5 border border-[#F7EBD5]/22 bg-[#080A12]/55 backdrop-blur-md text-xs uppercase tracking-[0.2em] text-[#F7EBD5]/85 hover:border-[#D6AD62] cursor-pointer"
                >
                  See Frames
                </button>
              </div>
            </div>

            {/* 3D Spreading Polaroid Fan + Central QR Card */}
            <div className="lg:col-span-7 flex items-center justify-center py-4 lg:py-6">
              <div className="relative w-full max-w-[340px] sm:max-w-[480px] h-[290px] sm:h-[380px] flex items-center justify-center preserve-3d scale-[0.82] sm:scale-100 origin-center">
                {/* Left Polaroid fans outward in 3D */}
                <motion.div
                  style={
                    reducedMotion
                      ? { x: -110, rotate: -10 }
                      : {
                          x: cardLeftX,
                          y: cardLeftY,
                          rotateZ: cardLeftRotZ,
                          rotateY: cardLeftRotY,
                        }
                  }
                  className="absolute w-44 sm:w-52 h-60 sm:h-68 bg-[#F4E9D5] p-3 pb-10 shadow-[0_32px_70px_rgba(0,0,0,0.68)] border border-[#D4BF9E] will-change-transform"
                >
                  <div className="w-full h-full bg-gradient-to-br from-[#341E2E] via-[#1C2138] to-[#0E1320] flex flex-col items-center justify-center text-center px-3">
                    <span className="text-[10px] uppercase tracking-[0.24em] text-[#D6AD62]/80">
                      Oct 2026
                    </span>
                    <span className="font-editorial italic text-lg text-[#F7EBD5] mt-1">
                      Best night
                    </span>
                  </div>
                  <p className="font-handwritten text-xl text-[#3D2E1D] text-center mt-2">
                    Our favourite photo
                  </p>
                </motion.div>

                {/* Right Polaroid fans outward opposite side */}
                <motion.div
                  style={
                    reducedMotion
                      ? { x: 112, rotate: 10 }
                      : {
                          x: cardRightX,
                          y: cardRightY,
                          rotateZ: cardRightRotZ,
                          rotateY: cardRightRotY,
                        }
                  }
                  className="absolute w-44 sm:w-52 h-60 sm:h-68 bg-[#F5DFE4] p-3 pb-10 shadow-[0_32px_70px_rgba(0,0,0,0.68)] border border-[#D9A4AC]/80 will-change-transform"
                >
                  <div className="w-full h-full bg-gradient-to-br from-[#542B3D] via-[#281626] to-[#0F172A] flex flex-col items-center justify-center text-center px-3">
                    <span className="text-[10px] uppercase tracking-[0.24em] text-[#E9CF98]/85">
                      Dec 2026
                    </span>
                    <span className="font-editorial italic text-lg text-[#F7EBD5] mt-1">
                      One more
                    </span>
                  </div>
                  <p className="font-handwritten text-xl text-[#3D222B] text-center mt-2">
                    Kept for 2027
                  </p>
                </motion.div>

                {/* Central Private QR Seal Card rises forward toward viewer */}
                <motion.div
                  style={
                    reducedMotion
                      ? undefined
                      : {
                          scale: qrScale,
                          y: qrY,
                          rotateX: qrRx,
                          opacity: qrOpacity,
                          transformStyle: 'preserve-3d',
                        }
                  }
                  className="relative z-10 w-60 sm:w-68 h-72 rounded-3xl velvet-surface border-[#D6AD62]/45 p-6 flex flex-col justify-between text-center shadow-[0_40px_100px_rgba(0,0,0,0.82)] will-change-transform"
                >
                  <div className="flex items-center justify-between text-[10px] uppercase tracking-[0.24em] text-[#D6AD62]">
                    <span>Private QR</span>
                    <Lock className="w-3.5 h-3.5" />
                  </div>
                  <div className="mx-auto w-24 h-24 rounded-xl border border-[#D6AD62]/70 bg-[#F7EBD5] grid grid-cols-5 gap-1 p-2 shadow-inner">
                    {[
                      1, 1, 1, 0, 1,
                      1, 0, 1, 1, 0,
                      1, 1, 0, 1, 1,
                      0, 1, 1, 0, 1,
                      1, 0, 1, 1, 1,
                    ].map((on, i) => (
                      <span
                        key={i}
                        className={on ? 'bg-[#0F172A] rounded-[1px]' : 'bg-transparent'}
                      />
                    ))}
                  </div>
                  <div>
                    <p className="font-engraved text-2xl tracking-[0.18em] text-[#F7EBD5]">
                      L27
                    </p>
                    <p className="font-editorial italic text-base text-[#F7EBD5]/74 mt-1">
                      “Enter your name to open this letter.”
                    </p>
                  </div>
                </motion.div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =================================================================
          CHAPTER 05: 3D Depth Horizon Trio & Closing Call
          ================================================================= */}
      <section
        id="ch-explore"
        className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 pt-12 pb-28 relative z-10"
      >
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            {
              icon: BookOpen,
              title: 'My 2026',
              body: 'Six questions about your year. Save them and download a card or 9:16 story.',
              cta: 'Start',
              route: 'reflection' as PageRoute,
              yFrom: 68,
            },
            {
              icon: Music2,
              title: 'Music',
              body: '28 instrumental tunes plus your own MP3 uploads for any letter or the countdown.',
              cta: 'Open Music',
              route: 'music' as PageRoute,
              yFrom: 42,
            },
            {
              icon: Sparkles,
              title: 'Gallery',
              body: 'Look through firework styles, paper themes, 12 photo frames, and scrapbook layouts.',
              cta: 'Browse',
              route: 'gallery' as PageRoute,
              yFrom: 82,
            },
          ].map((card) => {
            const Icon = card.icon;
            return (
              <ScrollDepthBand key={card.title} tiltFrom={20} yFrom={card.yFrom} scaleFrom={0.9}>
                <Tilt3DCard
                  maxTilt={11}
                  onClick={() => onNavigate(card.route)}
                  className="group velvet-surface rounded-3xl p-7 flex flex-col justify-between gap-6 cursor-pointer hover:border-[#D6AD62]/55 transition-colors"
                >
                  <div className="space-y-3 preserve-3d pop-z-sm">
                    <span className="w-11 h-11 rounded-full bg-[#D6AD62]/15 border border-[#D6AD62]/40 flex items-center justify-center">
                      <Icon className="w-4.5 h-4.5 text-[#D6AD62]" />
                    </span>
                    <h3 className="font-editorial text-3xl text-[#F7EBD5] pt-1">
                      {card.title}
                    </h3>
                    <p className="text-sm text-[#F7EBD5]/70 leading-relaxed">
                      {card.body}
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.22em] text-[#D6AD62] group-hover:translate-x-1 transition-transform pop-z-sm">
                    {card.cta} <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </Tilt3DCard>
              </ScrollDepthBand>
            );
          })}
        </div>

        {/* Final Monumental Closing Horizon Call */}
        <ScrollDepthBand tiltFrom={14} yFrom={56} scaleFrom={0.92} className="mt-24 text-center">
          <p className="text-[11px] uppercase tracking-[0.34em] text-[#D6AD62] mb-4">
            Before Midnight
          </p>
          <h2 className="font-editorial text-4xl sm:text-6xl font-light text-[#F7EBD5] max-w-2xl mx-auto leading-tight">
            One honest note can make someone’s{' '}
            <span className="italic gold-shimmer-text">whole year.</span>
          </h2>
          <div className="mt-9 flex flex-wrap justify-center gap-3.5">
            <button
              type="button"
              onClick={() => onNavigate('create')}
              className="btn-gold-foil rounded-full inline-flex items-center gap-2.5 px-8 py-4 text-xs font-medium uppercase tracking-[0.22em] cursor-pointer"
            >
              <PenLine className="w-4 h-4" />
              <span>Write Your Letter</span>
            </button>
          </div>
        </ScrollDepthBand>
      </section>
    </div>
  );
}
