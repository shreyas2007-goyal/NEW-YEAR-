import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { X, ChevronLeft, ChevronRight } from 'lucide-react';
import type { ScrapbookEntry } from '../../types';
import { PhotoFrame } from './PhotoFrame';

interface ScrapbookViewProps {
  entries: ScrapbookEntry[];
  isDarkSurface?: boolean;
  accentColor?: string;
}

/**
 * Signature 5-Photo Editorial Scrapbook Spread ("Our Memories").
 * Uses a handcrafted asymmetric 2-up + 3-up tilted Polaroid/taped layout
 * when 4–5 photos are attached so it reads like a real kept album page.
 */
export function ScrapbookView({
  entries,
  isDarkSurface = true,
  accentColor = '#D6AD62',
}: ScrapbookViewProps) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  if (entries.length === 0) return null;

  const active = activeIndex !== null ? entries[activeIndex] : null;
  const visible = entries.slice(0, 5);
  const topRow = visible.length === 5 ? visible.slice(0, 2) : visible.slice(0, 2);
  const bottomRow = visible.length > 2 ? visible.slice(2, 5) : [];

  return (
    <section className="mt-16 pt-12 border-t border-current/15">
      <div className="text-center mb-10">
        <p className="text-[10px] uppercase tracking-[0.3em] mb-2" style={{ color: accentColor }}>
          Our Photos
        </p>
        <h4 className="font-editorial text-3xl sm:text-4xl font-light">
          Memories From 2026
        </h4>
        <div className="gilt-rule mx-auto mt-4 w-28" />
      </div>

      {/* Top Row (1–2 Hero Prints) */}
      <div
        className={`grid gap-8 items-center justify-items-center ${
          topRow.length === 1 ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-2'
        }`}
      >
        {topRow.map((entry, idx) => (
          <motion.div
            key={entry.id}
            initial={{ opacity: 0, y: 20, rotate: idx % 2 === 0 ? -3 : 3 }}
            whileInView={{ opacity: 1, y: 0, rotate: entry.tiltDeg || (idx % 2 === 0 ? -2.2 : 2.2) }}
            whileHover={{ rotate: 0, scale: 1.03, y: -4 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.6, delay: idx * 0.08 }}
            className="w-full max-w-[330px]"
          >
            <PhotoFrame
              frame={entry.frame}
              src={entry.url}
              caption={entry.caption}
              dateLabel={entry.dateLabel}
              index={idx + 1}
              compact
              onClick={() => setActiveIndex(idx)}
            />
            {entry.description && (
              <p
                className={`mt-2.5 text-center text-sm font-editorial italic px-3 ${
                  isDarkSurface ? 'text-[#F7EBD5]/72' : 'text-[#2B201A]/75'
                }`}
              >
                {entry.description}
              </p>
            )}
          </motion.div>
        ))}
      </div>

      {/* Bottom Row (Up to 3 Scrapbook Keepsakes for the full 5-photo spread) */}
      {bottomRow.length > 0 && (
        <div
          className={`mt-9 grid gap-7 items-center justify-items-center ${
            bottomRow.length === 1
              ? 'grid-cols-1'
              : bottomRow.length === 2
                ? 'grid-cols-1 sm:grid-cols-2'
                : 'grid-cols-1 sm:grid-cols-3'
          }`}
        >
          {bottomRow.map((entry, rIdx) => {
            const realIdx = rIdx + 2;
            const defaultTilt = rIdx === 0 ? -2.8 : rIdx === 1 ? 1.4 : -1.9;
            return (
              <motion.div
                key={entry.id}
                initial={{ opacity: 0, y: 20, rotate: defaultTilt * 1.4 }}
                whileInView={{ opacity: 1, y: 0, rotate: entry.tiltDeg || defaultTilt }}
                whileHover={{ rotate: 0, scale: 1.04, y: -5 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.6, delay: rIdx * 0.08 }}
                className="w-full max-w-[260px]"
              >
                <PhotoFrame
                  frame={entry.frame}
                  src={entry.url}
                  caption={entry.caption}
                  dateLabel={entry.dateLabel}
                  index={realIdx + 1}
                  compact
                  onClick={() => setActiveIndex(realIdx)}
                />
                {entry.description && (
                  <p
                    className={`mt-2 text-center text-xs font-editorial italic px-2 ${
                      isDarkSurface ? 'text-[#F7EBD5]/68' : 'text-[#2B201A]/72'
                    }`}
                  >
                    {entry.description}
                  </p>
                )}
              </motion.div>
            );
          })}
        </div>
      )}

      {/* Fullscreen Lightbox */}
      <AnimatePresence>
        {active && activeIndex !== null && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[70] bg-[#060810]/94 backdrop-blur-sm flex items-center justify-center p-4 sm:p-8"
            onClick={() => setActiveIndex(null)}
            role="dialog"
            aria-modal="true"
            aria-label="Scrapbook memory lightbox"
          >
            <button
              type="button"
              onClick={() => setActiveIndex(null)}
              aria-label="Close memory"
              className="rounded-full absolute top-5 right-5 p-2.5 border border-[#D6AD62]/35 bg-[#080A12]/70 text-[#F7EBD5] hover:border-[#D6AD62] cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            {visible.length > 1 && (
              <>
                <button
                  type="button"
                  aria-label="Previous memory"
                  onClick={(e) => {
                    e.stopPropagation();
                    setActiveIndex((activeIndex - 1 + visible.length) % visible.length);
                  }}
                  className="rounded-full absolute left-3 sm:left-8 p-2.5 border border-[#D6AD62]/30 bg-[#080A12]/75 text-[#F7EBD5] hover:border-[#D6AD62] cursor-pointer"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  aria-label="Next memory"
                  onClick={(e) => {
                    e.stopPropagation();
                    setActiveIndex((activeIndex + 1) % visible.length);
                  }}
                  className="rounded-full absolute right-3 sm:right-8 p-2.5 border border-[#D6AD62]/30 bg-[#080A12]/75 text-[#F7EBD5] hover:border-[#D6AD62] cursor-pointer"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              </>
            )}

            <motion.div
              key={active.id}
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.94 }}
              transition={{ duration: 0.35 }}
              onClick={(e) => e.stopPropagation()}
              className="max-w-xl w-full text-center"
            >
              <PhotoFrame
                frame={active.frame}
                src={active.url}
                caption={active.caption}
                dateLabel={active.dateLabel}
                index={activeIndex + 1}
              />
              {active.description && (
                <p className="mt-5 font-editorial italic text-xl text-[#F7EBD5]/88">
                  {active.description}
                </p>
              )}
              <p className="mt-3 text-[11px] uppercase tracking-[0.26em] text-[#D6AD62]/78">
                {activeIndex + 1} of {visible.length}
              </p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
