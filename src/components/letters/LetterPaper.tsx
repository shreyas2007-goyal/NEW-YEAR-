import { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import type { LetterData, LetterPhoto } from '../../types';
import { LETTER_THEMES } from '../../data/themes';
import { PhotoFrame } from './PhotoFrame';
import { ScrapbookView } from './ScrapbookView';
import { VoiceReadBar } from './VoiceReadBar';

interface LetterPaperProps {
  letter: LetterData;
  instant?: boolean;
  onReplay?: () => void;
}

export function LetterPaper({ letter, instant = false, onReplay }: LetterPaperProps) {
  const theme = LETTER_THEMES[letter.themeId] || LETTER_THEMES['midnight-gold'];
  const [speakingIdx, setSpeakingIdx] = useState<number>(-1);
  const paraRefs = useRef<Array<HTMLParagraphElement | null>>([]);

  const petals = useMemo(
    () =>
      Array.from({ length: 12 }, (_, i) => ({
        id: i,
        left: `${(i * 17.3 + 5) % 95}%`,
        delay: `${(i * 1.15) % 8}s`,
        duration: `${9 + (i % 5) * 2.2}s`,
        size: 6 + (i % 3) * 3,
      })),
    []
  );

  // Smoothly scroll the active narrated paragraph into comfortable view
  useEffect(() => {
    if (speakingIdx >= 0 && paraRefs.current[speakingIdx]) {
      paraRefs.current[speakingIdx]?.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      });
    }
  }, [speakingIdx]);

  const photosByPlacement = (placement: LetterPhoto['placement']) =>
    letter.photos.filter((p) => p.placement === placement);

  const abovePhotos = photosByPlacement('above');
  const between1Photos = photosByPlacement('between-1');
  const between2Photos = photosByPlacement('between-2');
  const endPhotos = photosByPlacement('end');
  const collagePhotos = photosByPlacement('collage');
  const memoryPhotos = photosByPlacement('memories');

  const combinedScrapbook = [
    ...letter.scrapbook,
    ...memoryPhotos.map((p, i) => ({
      id: p.id,
      mediaId: p.mediaId,
      url: p.url,
      frame: p.frame,
      caption: p.caption || '',
      dateLabel: p.dateLabel || '',
      description: p.description || '',
      tiltDeg: i % 2 === 0 ? -1.8 : 1.8,
    })),
  ];

  const isHandwriting = theme.bodyFont.includes('Caveat');
  const salutation =
    letter.salutation ||
    (letter.receiverName ? `Dear ${letter.receiverName},` : 'Dear friend,');

  // Build exact speech script including salutation/closing for expressive natural read-through
  const spokenParagraphs = useMemo(() => {
    const list: string[] = [];
    letter.paragraphs.forEach((p) => {
      if (p.trim()) list.push(p.trim());
    });
    return list;
  }, [letter.paragraphs]);

  const renderPhotoRow = (items: LetterPhoto[], startIdx = 1) => {
    if (items.length === 0) return null;
    return (
      <div
        className={`my-9 grid gap-7 ${
          items.length === 1 ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-2'
        } items-center justify-items-center`}
      >
        {items.map((p, idx) => (
          <PhotoFrame
            key={p.id}
            frame={p.frame}
            src={p.url}
            caption={p.caption}
            dateLabel={p.dateLabel}
            index={startIdx + idx}
          />
        ))}
      </div>
    );
  };

  return (
    <motion.article
      initial={instant ? false : { opacity: 0, y: 34, scale: 0.975 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
      style={{
        borderColor: theme.paperBorder,
        color: theme.inkColor,
      }}
      className={`relative mx-auto w-full max-w-[780px] rounded-[24px] overflow-hidden ${theme.paperClass} border shadow-[0_40px_110px_rgba(0,0,0,0.68)] px-6 py-10 sm:px-14 sm:py-14`}
    >
      {/* Gentle drifting gold/rose petal motes */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden opacity-60" aria-hidden="true">
        {petals.map((pt) => (
          <span
            key={pt.id}
            className="petal-drift absolute top-0 rounded-full"
            style={{
              left: pt.left,
              width: pt.size,
              height: pt.size * 0.65,
              animationDelay: pt.delay,
              animationDuration: pt.duration,
              background:
                theme.id === 'rose-romance' || theme.id === 'dreamy-night-sky'
                  ? 'radial-gradient(circle, rgba(217,164,172,0.85), rgba(140,60,82,0.25))'
                  : 'radial-gradient(circle, rgba(214,173,98,0.85), rgba(214,173,98,0.1))',
            }}
          />
        ))}
      </div>

      {/* Subtle Corner Filigree */}
      {theme.ornamentStyle === 'gilt-corners' && (
        <>
          <span className="pointer-events-none absolute top-5 left-5 w-7 h-7 border-t border-l rounded-tl-md opacity-70" style={{ borderColor: theme.accentColor }} />
          <span className="pointer-events-none absolute top-5 right-5 w-7 h-7 border-t border-r rounded-tr-md opacity-70" style={{ borderColor: theme.accentColor }} />
          <span className="pointer-events-none absolute bottom-5 left-5 w-7 h-7 border-b border-l rounded-bl-md opacity-70" style={{ borderColor: theme.accentColor }} />
          <span className="pointer-events-none absolute bottom-5 right-5 w-7 h-7 border-b border-r rounded-br-md opacity-70" style={{ borderColor: theme.accentColor }} />
        </>
      )}

      {/* Header metadata */}
      <div
        className="relative z-10 flex flex-wrap items-center justify-between gap-2 pb-5 border-b text-[11px] uppercase tracking-[0.22em]"
        style={{ borderColor: theme.paperBorder, color: theme.inkMuted }}
      >
        <span>{letter.dateStamp || 'December 31, 11:59 PM'}</span>
        <span style={{ color: theme.accentColor }}>
          ✦ {theme.name} · 2027
        </span>
      </div>

      {/* Expressive "Read Letter" Voice Bar */}
      {(spokenParagraphs.length > 0 || letter.voiceNoteUrl) && (
        <div className="relative z-10 mt-6">
          <VoiceReadBar
            paragraphs={spokenParagraphs}
            voiceNoteUrl={letter.voiceNoteUrl}
            defaultVoiceName={letter.voicePreset?.voiceName}
            defaultRate={letter.voicePreset?.rate}
            defaultPitch={letter.voicePreset?.pitch}
            accentColor={theme.accentColor}
            isDark={theme.isDark}
            onParagraphChange={setSpeakingIdx}
          />
        </div>
      )}

      {/* Optional letter title */}
      {letter.title && (
        <h3
          className="relative z-10 mt-9 text-3xl sm:text-5xl font-light tracking-wide leading-tight"
          style={{ fontFamily: theme.headingFont, color: theme.inkColor }}
        >
          {letter.title}
        </h3>
      )}

      {/* Photos placed above */}
      <div className="relative z-10">{renderPhotoRow(abovePhotos, 1)}</div>

      {/* Salutation */}
      <p
        className={`relative z-10 mt-8 ${isHandwriting ? 'text-4xl sm:text-[46px]' : 'text-3xl sm:text-4xl italic'}`}
        style={{ fontFamily: theme.bodyFont, color: theme.accentColor }}
      >
        {salutation}
      </p>

      {/* Personal Memory Callout */}
      {letter.memory && letter.memory.trim().length > 0 && (
        <blockquote
          className="relative z-10 mt-6 pl-5 border-l-2 italic text-base sm:text-lg leading-relaxed opacity-85"
          style={{
            borderColor: theme.accentColor,
            color: theme.inkMuted,
            fontFamily: theme.headingFont,
          }}
        >
          “{letter.memory.trim()}”
        </blockquote>
      )}

      {/* Progressive Paragraph Reveal with Speaking Highlight */}
      {letter.paragraphs.length > 0 ? (
        <div
          className={`relative z-10 mt-7 space-y-6 ${
            isHandwriting
              ? 'text-[27px] sm:text-[31px] leading-[1.52]'
              : 'text-[19px] sm:text-[22px] leading-[1.86]'
          }`}
          style={{ fontFamily: theme.bodyFont }}
        >
          {letter.paragraphs.map((para, idx) => (
            <div key={idx}>
              <motion.p
                ref={(el) => {
                  paraRefs.current[idx] = el;
                }}
                initial={instant ? false : { opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.78,
                  delay: instant ? 0 : 0.25 + idx * 0.22,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className={`whitespace-pre-wrap py-1 transition-all duration-300 ${
                  speakingIdx === idx ? 'para-speaking' : ''
                }`}
              >
                {para}
              </motion.p>
              {idx === 0 && renderPhotoRow(between1Photos, 2)}
              {idx === 1 && renderPhotoRow(between2Photos, 4)}
            </div>
          ))}
        </div>
      ) : (
        <div className="relative z-10 my-6">
          <p
            className="text-3xl sm:text-5xl font-light italic text-center py-4"
            style={{ fontFamily: theme.headingFont, color: theme.inkColor }}
          >
            Happy New Year 2027
          </p>
          {renderPhotoRow([...between1Photos, ...between2Photos], 2)}
        </div>
      )}

      {/* Collage strip */}
      {collagePhotos.length > 0 && (
        <div className="relative z-10 my-10">
          <p
            className="text-center text-[10px] uppercase tracking-[0.3em] mb-5"
            style={{ color: theme.accentColor }}
          >
            Captured Moments
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 items-center justify-items-center">
            {collagePhotos.map((p, idx) => (
              <PhotoFrame
                key={p.id}
                frame={p.frame}
                src={p.url}
                caption={p.caption}
                dateLabel={p.dateLabel}
                tiltDeg={idx % 2 === 0 ? -2.4 : 2.2}
                compact
                index={idx + 1}
              />
            ))}
          </div>
        </div>
      )}

      {/* Photos at end */}
      <div className="relative z-10">{renderPhotoRow(endPhotos, 6)}</div>

      {/* Closing & signature */}
      <motion.footer
        initial={instant ? false : { opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{
          duration: 0.85,
          delay: instant ? 0 : 0.35 + letter.paragraphs.length * 0.2,
        }}
        className="relative z-10 mt-12 pt-8 border-t"
        style={{ borderColor: theme.paperBorder }}
      >
        {letter.closingMessage && (
          <p
            className="italic text-xl sm:text-2xl leading-snug mb-6"
            style={{ fontFamily: theme.headingFont, color: theme.inkColor }}
          >
            {letter.closingMessage}
          </p>
        )}

        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p
              className="text-[11px] uppercase tracking-[0.24em] mb-2"
              style={{ color: theme.inkMuted }}
            >
              Written for you by
            </p>
            <p
              className="text-3xl sm:text-4xl"
              style={{ fontFamily: theme.signatureFont, color: theme.accentColor }}
            >
              {letter.signature || letter.senderName || 'Yours'}
            </p>
          </div>

          {onReplay && (
            <button
              type="button"
              onClick={onReplay}
              className="rounded-full px-5 py-2.5 text-[11px] uppercase tracking-[0.2em] border transition-all cursor-pointer hover:scale-[1.03]"
              style={{
                borderColor: theme.accentColor,
                color: theme.inkColor,
              }}
            >
              Read My Letter Again
            </button>
          )}
        </div>
      </motion.footer>

      {/* Our Memories Scrapbook */}
      <div className="relative z-10">
        <ScrapbookView
          entries={combinedScrapbook}
          isDarkSurface={theme.isDark}
          accentColor={theme.accentColor}
        />
      </div>
    </motion.article>
  );
}
