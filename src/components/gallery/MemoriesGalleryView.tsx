import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles, X, ArrowRight } from 'lucide-react';
import { GALLERY_ITEMS, GALLERY_SECTIONS, type GalleryCollectionItem } from '../../data/galleryData';
import { LETTER_THEMES } from '../../data/themes';
import { PhotoFrame } from '../letters/PhotoFrame';
import { FireworksCanvas } from '../cinema/FireworksCanvas';
import { Tilt3DCard } from '../cinema/Scroll3D';
import type { PhotoFrameId, ThemeId } from '../../types';

interface MemoriesGalleryViewProps {
  onUseTheme: (themeId: ThemeId) => void;
  onUseFrame: (frameId: PhotoFrameId) => void;
}

export function MemoriesGalleryView({ onUseTheme, onUseFrame }: MemoriesGalleryViewProps) {
  const [section, setSection] = useState<'all' | GalleryCollectionItem['section']>('all');
  const [activeFirework, setActiveFirework] = useState<GalleryCollectionItem | null>(null);

  const items = GALLERY_ITEMS.filter((it) => section === 'all' || it.section === section);

  const renderVisualPlate = (item: GalleryCollectionItem) => {
    if (item.section === 'fireworks') {
      return (
        <div className="relative aspect-[4/3] bg-[#080A12] overflow-hidden flex items-center justify-center">
          <div
            className="w-40 h-40 rounded-full opacity-50 blur-xl"
            style={{ background: `radial-gradient(circle, ${item.accent}, transparent 72%)` }}
          />
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-4">
            <Sparkles className="w-7 h-7 mb-2" style={{ color: item.accent }} />
            <span className="font-editorial italic text-xl text-[#F7EBD5]">
              Interactive Sky Plate
            </span>
            <span className="mt-1 text-[10px] uppercase tracking-[0.22em] text-[#D6AD62]/85">
              Tap to launch live burst
            </span>
          </div>
        </div>
      );
    }

    if (item.section === 'templates' && item.themeId) {
      const theme = LETTER_THEMES[item.themeId];
      return (
        <div className={`aspect-[4/3] ${theme.paperClass} p-6 flex flex-col justify-between border-b border-[#D6AD62]/20`}>
          <div className="flex justify-between text-[9px] uppercase tracking-[0.24em]" style={{ color: theme.accentColor }}>
            <span>Dec 31</span>
            <span>2027</span>
          </div>
          <div>
            <p className="font-editorial italic text-2xl leading-tight" style={{ color: theme.inkColor }}>
              My dearest,
            </p>
            <div className="mt-2.5 space-y-1.5 opacity-25">
              <div className="h-1 w-full" style={{ backgroundColor: theme.inkColor }} />
              <div className="h-1 w-4/5" style={{ backgroundColor: theme.inkColor }} />
            </div>
          </div>
          <p className="font-signature text-2xl" style={{ color: theme.accentColor }}>
            Always yours
          </p>
        </div>
      );
    }

    if (item.section === 'frames' && item.frameId) {
      return (
        <div className="aspect-[4/3] bg-[#0B101E] flex items-center justify-center p-4 overflow-hidden">
          <div className="scale-[0.72] origin-center pointer-events-none">
            <PhotoFrame
              frame={item.frameId}
              src=""
              caption="Sample Memory"
              dateLabel="DEC 2026"
              compact
            />
          </div>
        </div>
      );
    }

    if (item.section === 'invitations') {
      return (
        <div className="aspect-[4/3] bg-gradient-to-br from-[#121C32] to-[#080A12] p-5 flex flex-col items-center justify-center text-center border-b border-[#D6AD62]/20">
          <div className="w-16 h-16 border-2 border-[#D6AD62] bg-[#F7EBD5] grid grid-cols-3 gap-0.5 p-1.5">
            {Array.from({ length: 9 }).map((_, idx) => (
              <span
                key={idx}
                className={idx % 2 === 0 || idx === 4 ? 'bg-[#10182B]' : 'bg-transparent'}
              />
            ))}
          </div>
          <p className="mt-3 font-engraved text-xs tracking-[0.2em] text-[#D6AD62]">
            A LETTER TO 2027
          </p>
          <p className="text-[10px] text-[#F7EBD5]/55 mt-0.5">Name-Locked QR</p>
        </div>
      );
    }

    if (item.section === 'greetings') {
      return (
        <div className="aspect-[4/3] bg-gradient-to-b from-[#171B2C] to-[#080A12] p-6 flex flex-col items-center justify-center text-center">
          <span className="w-12 h-px bg-[#D6AD62]/60 mb-4" />
          <p className="font-editorial italic text-2xl text-[#F7EBD5]">{item.title}</p>
          <span className="w-12 h-px bg-[#D6AD62]/60 mt-4" />
        </div>
      );
    }

    return (
      <div className="aspect-[4/3] bg-[#0B101E] p-5 flex items-center justify-center gap-3 overflow-hidden">
        <div className="w-24 h-28 bg-[#FAF5EB] p-1.5 pb-5 -rotate-6 border border-[#E2D9C4] shadow-lg">
          <div className="w-full h-full bg-[#242C42]" />
        </div>
        <div className="w-24 h-28 bg-[#F4E1E5] p-1.5 pb-5 rotate-6 border border-[#D9A4AC] shadow-lg">
          <div className="w-full h-full bg-[#542B3D]" />
        </div>
      </div>
    );
  };

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-6 sm:py-16">
      <div className="text-center max-w-2xl mx-auto mb-6 sm:mb-10">
        <p className="text-[11px] uppercase tracking-[0.3em] text-[#D6AD62] mb-3">
          Browse
        </p>
        <h2 className="font-editorial text-4xl sm:text-5xl font-light text-[#F7EBD5]">
          Gallery
        </h2>
        <p className="mt-3 text-sm sm:text-base text-[#F7EBD5]/68">
          Fireworks, letter styles, 12 photo frames, QR cards, greetings, and scrapbook layouts.
        </p>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center justify-start sm:justify-center gap-1.5 overflow-x-auto no-scrollbar pb-2 mb-6 sm:mb-9">
        {GALLERY_SECTIONS.map((sec) => (
          <button
            key={sec.id}
            type="button"
            onClick={() => setSection(sec.id)}
            className={`rounded-full px-4 py-1.5 text-[11px] uppercase tracking-[0.16em] border whitespace-nowrap transition-all cursor-pointer ${
              section === sec.id
                ? 'border-[#D6AD62] bg-[#D6AD62] text-[#080A12] font-medium'
                : 'border-[#F7EBD5]/16 bg-[#0B1120]/55 text-[#F7EBD5]/76 hover:border-[#D6AD62]/55'
            }`}
          >
            {sec.label}
          </button>
        ))}
      </div>

      {/* Gallery Grid with tactile 3D tilt cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {items.map((item, idx) => (
          <motion.div
            key={item.id}
            layout
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: idx * 0.03 }}
          >
            <Tilt3DCard
              maxTilt={9}
              onClick={() => {
                if (item.section === 'fireworks') setActiveFirework(item);
                else if (item.themeId) onUseTheme(item.themeId);
                else if (item.frameId) onUseFrame(item.frameId);
              }}
              className="group rounded-3xl velvet-surface hover:border-[#D6AD62]/55 transition-colors flex flex-col cursor-pointer overflow-hidden"
            >
              {renderVisualPlate(item)}
              <div className="p-5 flex-1 flex flex-col justify-between preserve-3d">
                <div className="pop-z-sm">
                  <p className="text-[10px] uppercase tracking-[0.24em] text-[#D6AD62]/85 mb-1">
                    {item.subtitle}
                  </p>
                  <h3 className="font-editorial text-2xl text-[#F7EBD5] leading-snug">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-xs text-[#F7EBD5]/62 leading-relaxed">
                    {item.description}
                  </p>
                </div>
                <div className="mt-4 pt-3 border-t border-[#F7EBD5]/10 flex items-center gap-1.5 text-[11px] uppercase tracking-[0.18em] text-[#D6AD62] group-hover:translate-x-1 transition-transform pop-z-sm">
                  <span>
                    {item.section === 'fireworks'
                      ? 'Launch Interactive Sky'
                      : item.themeId
                        ? 'Write With This Theme'
                        : item.frameId
                          ? 'Try This Frame'
                          : 'Open Studio'}
                  </span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </div>
              </div>
            </Tilt3DCard>
          </motion.div>
        ))}
      </div>

      {/* Interactive Fireworks Preview Modal */}
      <AnimatePresence>
        {activeFirework && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[80] bg-[#080A12] flex flex-col"
            role="dialog"
            aria-modal="true"
            aria-label={activeFirework.title}
          >
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#D6AD62]/25 bg-[#080A12] z-30">
              <div>
                <p className="text-[10px] uppercase tracking-[0.26em] text-[#D6AD62]">
                  Live Interactive Fireworks
                </p>
                <h3 className="font-editorial text-2xl text-[#F7EBD5]">{activeFirework.title}</h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveFirework(null)}
                aria-label="Close fireworks viewer"
                className="p-2 border border-[#D6AD62]/40 text-[#F7EBD5] hover:bg-[#D6AD62] hover:text-[#080A12] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 min-h-0">
              <FireworksCanvas
                mode="interactive"
                initialStyle={activeFirework.fireworkPreset || 'auto'}
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
