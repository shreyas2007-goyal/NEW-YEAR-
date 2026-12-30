import { useEffect, useState } from 'react';
import { PenLine, Music2 } from 'lucide-react';
import type { LetterCategoryId, ThemeId } from '../types';
import { LETTER_CATEGORIES, SAMPLE_LETTERS } from '../data/sampleLetters';
import { THEME_LIST } from '../data/themes';
import { EnvelopeStage } from '../components/letters/EnvelopeStage';
import { useMusic } from '../audio/MusicContext';

interface ExploreLettersPageProps {
  initialCategory?: LetterCategoryId;
  onWriteSimilar: (themeId: ThemeId) => void;
}

export function ExploreLettersPage({
  initialCategory = 'deep-love',
  onWriteSimilar,
}: ExploreLettersPageProps) {
  const [activeCategory, setActiveCategory] = useState<LetterCategoryId>(initialCategory);
  const [themeOverride, setThemeOverride] = useState<ThemeId | null>(null);
  const { selectAndPlay } = useMusic();

  useEffect(() => {
    setActiveCategory(initialCategory);
    setThemeOverride(null);
  }, [initialCategory]);

  const meta = LETTER_CATEGORIES.find((c) => c.id === activeCategory)!;
  const baseLetter = SAMPLE_LETTERS.find((l) => l.category === activeCategory)!;
  const displayedLetter = {
    ...baseLetter,
    themeId: themeOverride || baseLetter.themeId,
  };

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-6 sm:py-16">
      <div className="text-center max-w-2xl mx-auto mb-6 sm:mb-10">
        <p className="text-[11px] uppercase tracking-[0.3em] text-[#D6AD62] mb-3">
          Read Examples
        </p>
        <h2 className="font-editorial text-4xl sm:text-5xl font-light text-[#F7EBD5]">
          Sample Letters
        </h2>
        <p className="mt-3 text-sm sm:text-base text-[#F7EBD5]/68">
          Five letters for different people. Tap a seal to open one, or try another paper style.
        </p>
      </div>

      {/* Category Selector */}
      <div className="flex items-center justify-start sm:justify-center gap-1.5 overflow-x-auto no-scrollbar pb-2 mb-5 sm:mb-8">
        {LETTER_CATEGORIES.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => {
              setActiveCategory(cat.id);
              setThemeOverride(null);
            }}
            className={`rounded-full px-4 py-2 text-[11px] uppercase tracking-[0.16em] border whitespace-nowrap transition-all cursor-pointer ${
              activeCategory === cat.id
                ? 'border-[#D6AD62] bg-[#D6AD62] text-[#080A12] font-medium shadow-[0_6px_20px_rgba(214,173,98,0.28)]'
                : 'border-[#F7EBD5]/16 bg-[#0B1120]/55 text-[#F7EBD5]/76 hover:border-[#D6AD62]/55'
            }`}
          >
            {cat.label}
          </button>
        ))}
      </div>

      {/* Quick Theme Switcher & Soundtrack Action */}
      <div className="mx-auto max-w-3xl rounded-2xl velvet-surface flex flex-wrap items-center justify-between gap-4 px-5 py-3.5 mb-6">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-[10px] uppercase tracking-[0.22em] text-[#F7EBD5]/55 mr-1">
            Stationery:
          </span>
          {THEME_LIST.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setThemeOverride(t.id)}
              title={t.name}
              className={`inline-flex items-center justify-center gap-1.5 min-w-[36px] min-h-[34px] px-2.5 py-1.5 rounded-lg text-[10px] uppercase tracking-[0.14em] border cursor-pointer ${
                displayedLetter.themeId === t.id
                  ? 'border-[#D6AD62] bg-[#D6AD62]/15 text-[#F7EBD5]'
                  : 'border-[#F7EBD5]/14 text-[#F7EBD5]/62 hover:border-[#D6AD62]/45'
              }`}
            >
              <span
                className="w-2 h-2 rounded-full"
                style={{ backgroundColor: t.previewSwatch[2] }}
              />
              <span className="hidden sm:inline">{t.name.split(' ')[0]}</span>
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => void selectAndPlay(meta.defaultMusicId, { force: true })}
          className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.16em] text-[#D6AD62] hover:underline cursor-pointer"
        >
          <Music2 className="w-3.5 h-3.5" /> Play Pairing Score
        </button>
      </div>

      {/* Interactive Wax Seal Envelope & Letter Paper */}
      <EnvelopeStage letter={displayedLetter} autoStartMusic />

      {/* CTA to write your own */}
      <div className="mt-14 text-center">
        <p className="font-editorial italic text-2xl text-[#F7EBD5]/85 mb-5">
          Want to write one yourself with photos and a private link?
        </p>
        <button
          type="button"
          onClick={() => onWriteSimilar(displayedLetter.themeId)}
          className="btn-gold-foil rounded-full inline-flex items-center gap-2 px-7 py-3.5 text-xs font-medium uppercase tracking-[0.22em] cursor-pointer"
        >
          <PenLine className="w-3.5 h-3.5" /> Write With {THEME_LIST.find((t) => t.id === displayedLetter.themeId)?.name}
        </button>
      </div>
    </div>
  );
}
