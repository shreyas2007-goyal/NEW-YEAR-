import { useEffect, useId, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Volume2 } from 'lucide-react';
import type { LetterData } from '../../types';
import { LETTER_THEMES } from '../../data/themes';
import { WaxSeal } from './WaxSeal';
import { LetterPaper } from './LetterPaper';
import { audioEngine } from '../../audio/audioEngine';
import { useMusic } from '../../audio/MusicContext';
import { AudioBars } from '../ui/AudioBars';

interface EnvelopeStageProps {
  letter: LetterData;
  autoStartMusic?: boolean;
  onOpened?: () => void;
  startOpened?: boolean;
}

export function EnvelopeStage({
  letter,
  autoStartMusic = true,
  onOpened,
  startOpened = false,
}: EnvelopeStageProps) {
  const theme = LETTER_THEMES[letter.themeId] || LETTER_THEMES['midnight-gold'];
  const { selectAndPlay, playCustomUrl, currentTrack, isPlaying, togglePlay } = useMusic();
  const uid = useId().replace(/:/g, '');

  const [stage, setStage] = useState<'sealed' | 'cracking' | 'opening' | 'opened'>(
    startOpened ? 'opened' : 'sealed'
  );
  const [replayKey, setReplayKey] = useState(0);
  const [tilt, setTilt] = useState<{ rx: number; ry: number }>({ rx: 0, ry: 0 });

  useEffect(() => {
    setStage(startOpened ? 'opened' : 'sealed');
  }, [letter.id, startOpened]);

  const monogram = letter.receiverName?.trim()
    ? letter.receiverName.trim().slice(0, 1).toUpperCase()
    : '27';

  const startLetterMusic = () => {
    if (letter.customAudioUrl) {
      void playCustomUrl(letter.customAudioUrl, letter.customAudioTitle || 'Attached Song');
    } else if (letter.musicTrackId) {
      void selectAndPlay(letter.musicTrackId);
    }
  };

  const handleOpen = () => {
    if (stage !== 'sealed') return;
    audioEngine.unlock();
    audioEngine.playWaxSealBreak();
    setStage('cracking');
    setTilt({ rx: 0, ry: 0 });

    if (autoStartMusic) {
      startLetterMusic();
    }

    window.setTimeout(() => {
      audioEngine.playPaperUnfold();
      setStage('opening');
    }, 520);

    window.setTimeout(() => {
      setStage('opened');
      onOpened?.();
    }, 1580);
  };

  const handleReadAgain = () => {
    setStage('sealed');
    setReplayKey((k) => k + 1);
  };

  const grainId = `envGrain-${uid}`;
  const flapShadowId = `envFlapShadow-${uid}`;
  const flapGradId = `envFlapGrad-${uid}`;
  const pocketGradId = `envPocketGrad-${uid}`;

  // Authentic Euro-flap curved silhouette (museum invitation envelope proportions)
  const flapPath = 'M 2 2 L 498 2 Q 498 14 484 26 L 268 188 Q 250 201 232 188 L 16 26 Q 2 14 2 2 Z';
  const flapFoilLine = 'M 14 10 L 486 10 L 262 178 Q 250 187 238 178 Z';

  return (
    <div className="relative w-full py-4 sm:py-14">
      {/* Warm candlelit halo behind envelope / letter */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[620px] h-[520px] rounded-full blur-3xl opacity-38"
        style={{
          background: `radial-gradient(circle, ${theme.accentColor}45 0%, ${theme.waxPrimary}28 45%, transparent 74%)`,
        }}
      />

      <AnimatePresence mode="wait">
        {stage !== 'opened' ? (
          <motion.div
            key={`envelope-${letter.id}-${replayKey}`}
            initial={{ opacity: 0, y: 30, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -24, scale: 0.96 }}
            transition={{ duration: 0.78, ease: [0.22, 1, 0.36, 1] }}
            className="relative flex flex-col items-center"
          >
            {/* Interactive 3D Tilt Wrapper */}
            <div
              className="envelope-perspective w-full max-w-[520px] px-2"
              onPointerMove={(e) => {
                if (stage !== 'sealed') return;
                const r = e.currentTarget.getBoundingClientRect();
                const nx = (e.clientX - r.left) / r.width - 0.5;
                const ny = (e.clientY - r.top) / r.height - 0.5;
                setTilt({ rx: -ny * 9, ry: nx * 11 });
              }}
              onPointerLeave={() => setTilt({ rx: 0, ry: 0 })}
            >
              <div
                className="envelope-body relative w-full aspect-[1.54/1] transition-transform duration-200 ease-out"
                style={{
                  transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
                }}
              >
                {/* Ground contact floating shadow */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -bottom-7 left-[8%] right-[8%] h-10 rounded-full blur-2xl opacity-75"
                  style={{ background: 'radial-gradient(ellipse, rgba(0,0,0,0.85), transparent 72%)' }}
                />

                {/* Envelope Back Body & Fine Foil Interior Lining */}
                <div
                  className="absolute inset-0 rounded-[10px] overflow-hidden border"
                  style={{
                    background: theme.envelopeLining,
                    borderColor: theme.envelopeBorder,
                    boxShadow:
                      '0 36px 80px rgba(0,0,0,0.68), inset 0 1px 0 rgba(255,250,235,0.22)',
                  }}
                >
                  {/* Subtle diamond/linen gilt pattern lining */}
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 opacity-20"
                    style={{
                      backgroundImage: `repeating-linear-gradient(45deg, ${theme.accentColor}44 0px, ${theme.accentColor}44 1px, transparent 1px, transparent 14px), repeating-linear-gradient(-45deg, ${theme.accentColor}33 0px, ${theme.accentColor}33 1px, transparent 1px, transparent 14px)`,
                    }}
                  />
                </div>

                {/* Rising Deckle-Edge Letter Card inside Envelope */}
                <motion.div
                  aria-hidden="true"
                  animate={
                    stage === 'opening'
                      ? { y: '-56%', scale: 1.02, rotate: -0.5 }
                      : { y: '0%', scale: 1, rotate: 0 }
                  }
                  transition={{ duration: 0.96, ease: [0.22, 1, 0.36, 1] }}
                  className={`absolute left-[5.5%] right-[5.5%] top-[9%] bottom-[8%] rounded-[6px] ${theme.paperClass} border px-7 pt-6 shadow-[0_14px_38px_rgba(0,0,0,0.45)]`}
                  style={{ borderColor: theme.paperBorder, zIndex: 2 }}
                >
                  <div className="flex items-center justify-between border-b pb-2 mb-3" style={{ borderColor: theme.paperBorder }}>
                    <span className="text-[9px] uppercase tracking-[0.26em] opacity-60" style={{ color: theme.inkColor }}>
                      Dec 31 · 2026
                    </span>
                    <span className="text-[9px] uppercase tracking-[0.24em]" style={{ color: theme.accentColor }}>
                      ✦ 2027
                    </span>
                  </div>
                  <p
                    className="text-lg italic truncate"
                    style={{ fontFamily: theme.headingFont, color: theme.accentColor }}
                  >
                    {letter.salutation || `Dear ${letter.receiverName || 'friend'},`}
                  </p>
                  <div className="mt-3 space-y-2 opacity-22">
                    <div className="h-1.5 w-full rounded-full" style={{ backgroundColor: theme.inkColor }} />
                    <div className="h-1.5 w-11/12 rounded-full" style={{ backgroundColor: theme.inkColor }} />
                    <div className="h-1.5 w-3/4 rounded-full" style={{ backgroundColor: theme.inkColor }} />
                  </div>
                </motion.div>

                {/* Front Folded Envelope Pocket (Realistic SVG Lighting, Fold Creases, Grain & Scalloped Stamp) */}
                <svg
                  viewBox="0 0 500 325"
                  className="absolute inset-0 w-full h-full pointer-events-none rounded-[10px]"
                  style={{ zIndex: 4 }}
                  aria-hidden="true"
                >
                  <defs>
                    <filter id={grainId}>
                      <feTurbulence type="fractalNoise" baseFrequency="0.88" numOctaves="3" stitchTiles="stitch" />
                      <feColorMatrix type="saturate" values="0" />
                      <feComponentTransfer>
                        <feFuncA type="linear" slope="0.065" />
                      </feComponentTransfer>
                    </filter>

                    <linearGradient id={pocketGradId} x1="0%" y1="0%" x2="0%" y2="100%">
                      <stop offset="0%" stopColor={theme.envelopeFront} />
                      <stop offset="100%" stopColor={theme.envelopeBack} />
                    </linearGradient>

                    <linearGradient id={`leftWing-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor={theme.envelopeSide} stopOpacity="1" />
                      <stop offset="100%" stopColor={theme.envelopeBack} stopOpacity="0.96" />
                    </linearGradient>

                    <linearGradient id={`rightWing-${uid}`} x1="100%" y1="0%" x2="0%" y2="100%">
                      <stop offset="0%" stopColor={theme.envelopeSide} stopOpacity="0.94" />
                      <stop offset="100%" stopColor={theme.envelopeBack} stopOpacity="1" />
                    </linearGradient>
                  </defs>

                  {/* Left diagonal fold wing */}
                  <polygon points="0,0 258,172 0,325" fill={`url(#leftWing-${uid})`} />
                  <line x1="0" y1="0" x2="258" y2="172" stroke="#000" strokeOpacity="0.16" strokeWidth="1.2" />

                  {/* Right diagonal fold wing */}
                  <polygon points="500,0 242,172 500,325" fill={`url(#rightWing-${uid})`} />
                  <line x1="500" y1="0" x2="242" y2="172" stroke="#000" strokeOpacity="0.2" strokeWidth="1.2" />

                  {/* Soft crease shadow under bottom pocket overlap */}
                  <polygon points="0,325 250,148 500,325" fill="#000000" fillOpacity="0.22" transform="translate(0, -3)" />

                  {/* Bottom curved front pocket */}
                  <path
                    d="M 0 325 L 0 318 L 234 158 Q 250 147 266 158 L 500 318 L 500 325 Z"
                    fill={`url(#${pocketGradId})`}
                  />

                  {/* Subtle specular highlight along bottom fold bevel */}
                  <path
                    d="M 6 320 L 236 161 Q 250 152 264 161 L 494 320"
                    fill="none"
                    stroke={theme.accentColor}
                    strokeOpacity="0.34"
                    strokeWidth="1"
                  />

                  {/* Fine cotton paper grain */}
                  <rect width="500" height="325" filter={`url(#${grainId})`} />

                  {/* Outer hairline gilt border */}
                  <rect
                    x="10"
                    y="10"
                    width="480"
                    height="305"
                    rx="6"
                    fill="none"
                    stroke={theme.accentColor}
                    strokeOpacity="0.26"
                    strokeWidth="0.9"
                  />

                  {/* Vertical satin ribbon band tucked beneath wax seal */}
                  <rect x="242" y="156" width="16" height="169" fill={theme.waxPrimary} fillOpacity="0.38" />
                  <line x1="242" y1="156" x2="242" y2="325" stroke={theme.accentColor} strokeOpacity="0.45" strokeWidth="0.7" />
                  <line x1="258" y1="156" x2="258" y2="325" stroke={theme.accentColor} strokeOpacity="0.45" strokeWidth="0.7" />

                  {/* Vintage circular postmark on top-right corner */}
                  <g transform="translate(392, 62)" opacity="0.48" stroke={theme.stampInk} fill="none">
                    <circle cx="0" cy="0" r="26" strokeWidth="0.9" />
                    <circle cx="0" cy="0" r="20" strokeWidth="0.6" strokeDasharray="2 2" />
                    <line x1="-22" y1="-4" x2="-48" y2="-4" strokeWidth="0.7" />
                    <line x1="-22" y1="1" x2="-54" y2="1" strokeWidth="0.7" />
                    <line x1="-22" y1="6" x2="-45" y2="6" strokeWidth="0.7" />
                    <text
                      x="0"
                      y="-2"
                      textAnchor="middle"
                      fill={theme.stampInk}
                      stroke="none"
                      fontSize="6.2"
                      fontFamily="'Plus Jakarta Sans', sans-serif"
                      letterSpacing="1.1"
                    >
                      MIDNIGHT
                    </text>
                    <text
                      x="0"
                      y="7"
                      textAnchor="middle"
                      fill={theme.stampInk}
                      stroke="none"
                      fontSize="6.5"
                      fontFamily="'Cinzel', serif"
                      fontWeight="600"
                    >
                      2027
                    </text>
                  </g>
                </svg>

                {/* Scalloped Postage Stamp (HTML crisp typography) */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute top-3 right-3 sm:top-5 sm:right-5 w-10 h-12 sm:w-12 sm:h-15 flex flex-col items-center justify-center border border-dashed rounded-[2px] shadow-md"
                  style={{
                    zIndex: 5,
                    backgroundColor: theme.stampBg,
                    borderColor: theme.stampInk,
                    color: theme.stampInk,
                  }}
                >
                  <span className="text-[6px] sm:text-[7px] tracking-[0.2em] uppercase">JAN 1</span>
                  <span className="text-xs sm:text-sm leading-none my-0.5 sm:my-1">✦</span>
                  <span className="font-engraved text-[8px] sm:text-[9px] font-semibold">2027</span>
                </div>

                {/* Engraved Address Plaque on Lower Front Pocket */}
                <div
                  className="pointer-events-none absolute inset-x-0 bottom-3 sm:bottom-6 px-6 sm:px-8 text-center"
                  style={{ zIndex: 5, color: theme.envelopeInk }}
                >
                  <p className="text-[8px] sm:text-[9px] uppercase tracking-[0.3em] opacity-65">
                    For
                  </p>
                  <p
                    className="text-2xl sm:text-[38px] italic font-normal leading-tight mt-0.5 truncate drop-shadow-[0_2px_8px_rgba(0,0,0,0.3)]"
                    style={{ fontFamily: theme.headingFont }}
                  >
                    {letter.receiverName || 'Someone Special'}
                  </p>
                  <p className="text-[10px] sm:text-[11px] tracking-[0.2em] opacity-65 mt-0.5 sm:mt-1 truncate">
                    from {letter.senderName || 'midnight desk'}
                  </p>
                </div>

                {/* Curved 3D Rotating Euro-Flap with Drop Shadow & Gold Foil Inner Edge */}
                <div
                  aria-hidden="true"
                  className={`envelope-flap-top absolute inset-x-0 top-0 h-[62%] pointer-events-none ${
                    stage === 'opening' ? 'is-open' : ''
                  }`}
                  style={{ zIndex: stage === 'opening' ? 1 : 6 }}
                >
                  <svg viewBox="0 0 500 205" className="w-full h-full overflow-visible">
                    <defs>
                      <filter id={flapShadowId} x="-8%" y="-8%" width="116%" height="135%">
                        <feDropShadow dx="0" dy="9" stdDeviation="8" floodColor="#000000" floodOpacity="0.46" />
                      </filter>
                      <linearGradient id={flapGradId} x1="0%" y1="0%" x2="0%" y2="100%">
                        <stop offset="0%" stopColor={theme.envelopeFlap} />
                        <stop offset="78%" stopColor={theme.envelopeFront} />
                        <stop offset="100%" stopColor={theme.envelopeSide} />
                      </linearGradient>
                    </defs>
                    <path d={flapPath} fill={`url(#${flapGradId})`} filter={`url(#${flapShadowId})`} />
                    <path
                      d={flapFoilLine}
                      fill="none"
                      stroke={theme.accentColor}
                      strokeOpacity="0.42"
                      strokeWidth="1"
                    />
                    <path
                      d={flapPath}
                      fill="none"
                      stroke={theme.envelopeBorder}
                      strokeWidth="1.2"
                    />
                  </svg>
                </div>

                {/* Embossed Wax Seal Button seated right on the curved flap tongue */}
                <div
                  className="absolute left-1/2 top-[53%] sm:top-[57%] -translate-x-1/2 -translate-y-1/2 scale-[0.72] sm:scale-100 origin-center"
                  style={{ zIndex: 8 }}
                >
                  <WaxSeal
                    theme={theme}
                    monogram={monogram}
                    cracked={stage === 'cracking' || stage === 'opening'}
                    onClick={handleOpen}
                    size={86}
                    label="Tap to break the wax seal and open your letter"
                  />
                </div>
              </div>
            </div>

            <div className="mt-7 sm:mt-12 text-center">
              <button
                type="button"
                onClick={handleOpen}
                disabled={stage !== 'sealed'}
                className="btn-gold-foil rounded-full px-8 py-3.5 text-xs font-medium uppercase tracking-[0.24em] cursor-pointer disabled:opacity-60"
              >
                {stage === 'sealed' ? 'Tap Seal to Open' : 'Opening…'}
              </button>
              <p className="mt-3 text-xs text-[#F7EBD5]/52 font-editorial italic">
                Music starts when you open the letter.
              </p>
            </div>
          </motion.div>
        ) : (
          <motion.div
            key={`opened-${letter.id}-${replayKey}`}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7 }}
            className="relative w-full"
          >
            <div className="mx-auto max-w-[780px] mb-5 flex flex-wrap items-center justify-between gap-3 px-2 text-xs text-[#F7EBD5]/72">
              <span className="font-editorial italic text-base">
                {theme.name} stationery · Sealed for{' '}
                <strong className="text-[#F7EBD5] font-medium not-italic">{letter.receiverName}</strong>
              </span>
              <button
                type="button"
                onClick={() => {
                  if (letter.customAudioUrl && !isPlaying) {
                    void playCustomUrl(letter.customAudioUrl, letter.customAudioTitle);
                  } else {
                    void togglePlay();
                  }
                }}
                className="inline-flex items-center gap-2 rounded-full px-4 py-1.5 border border-[#D6AD62]/35 bg-[#0A0E18]/65 hover:border-[#D6AD62] text-[11px] uppercase tracking-[0.16em] text-[#D6AD62] cursor-pointer"
              >
                {isPlaying ? <AudioBars active color="#D6AD62" size="sm" /> : <Volume2 className="w-3.5 h-3.5" />}
                <span className="max-w-[180px] truncate">
                  {isPlaying && currentTrack ? currentTrack.title : 'Play Soundtrack'}
                </span>
              </button>
            </div>

            <LetterPaper letter={letter} onReplay={handleReadAgain} />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
