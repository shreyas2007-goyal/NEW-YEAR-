import { useEffect, useState } from 'react';
import { Download, RotateCcw, Check } from 'lucide-react';
import type { ReflectionAnswers } from '../../types';
import { EMPTY_REFLECTION, loadReflection, saveReflection } from '../../lib/drafts';
import { downloadReflectionCardPng } from '../../lib/invitationExport';
import { downloadTikTokWrappedStoryPng } from '../../lib/storyExport';

const PROMPTS: Array<{
  key: keyof Pick<
    ReflectionAnswers,
    'learned' | 'leavingBehind' | 'specialPerson' | 'favouriteMemory' | 'goal2027' | 'promiseToSelf'
  >;
  question: string;
  placeholder: string;
}> = [
  {
    key: 'learned',
    question: 'What did I learn in 2026?',
    placeholder: 'A quiet truth this year finally made clear…',
  },
  {
    key: 'leavingBehind',
    question: 'What am I leaving behind?',
    placeholder: 'A habit, worry, or expectation that no longer fits…',
  },
  {
    key: 'specialPerson',
    question: 'Who made my 2026 special?',
    placeholder: 'The names that softened the hardest months…',
  },
  {
    key: 'favouriteMemory',
    question: 'What was my favourite memory?',
    placeholder: 'One evening, laughter, or ordinary morning worth keeping…',
  },
  {
    key: 'goal2027',
    question: 'What do I want to achieve in 2027?',
    placeholder: 'Where you want to put your real time and energy…',
  },
  {
    key: 'promiseToSelf',
    question: 'What is one promise I am making to myself?',
    placeholder: 'One honest commitment you intend to honor…',
  },
];

export function My2026View() {
  const [answers, setAnswers] = useState<ReflectionAnswers>(() => loadReflection());
  const [savedPing, setSavedPing] = useState(false);

  useEffect(() => {
    const t = window.setTimeout(() => {
      saveReflection(answers);
      setSavedPing(true);
      window.setTimeout(() => setSavedPing(false), 1200);
    }, 500);
    return () => window.clearTimeout(t);
  }, [answers]);

  const handleClear = () => {
    if (!window.confirm('Clear your saved 2026 reflection answers?')) return;
    const empty = { ...EMPTY_REFLECTION, updatedAt: new Date().toISOString() };
    setAnswers(empty);
    saveReflection(empty);
  };

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-6 sm:py-16">
      <div className="text-center max-w-2xl mx-auto mb-8 sm:mb-12">
        <p className="text-[11px] uppercase tracking-[0.3em] text-[#D6AD62] mb-3">
          Year in Review
        </p>
        <h2 className="font-editorial text-4xl sm:text-5xl font-light text-[#F7EBD5]">
          My 2026
        </h2>
        <p className="mt-3 text-sm sm:text-base text-[#F7EBD5]/68 leading-relaxed">
          Six quick questions about your year. Your answers stay in your browser and export as a card or 9:16 story.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        {/* Form */}
        <div className="lg:col-span-7 space-y-6">
          <div>
            <label htmlFor="ref-author" className="block text-[11px] uppercase tracking-[0.22em] text-[#D6AD62] mb-2">
              Your Name (Optional, printed on card)
            </label>
            <input
              id="ref-author"
              type="text"
              maxLength={50}
              value={answers.authorName}
              onChange={(e) => setAnswers((p) => ({ ...p, authorName: e.target.value }))}
              placeholder="Write your name…"
              className="w-full px-4 py-3 bg-[#0D1322] border border-[#F7EBD5]/18 text-[#F7EBD5] placeholder:text-[#F7EBD5]/30 focus:border-[#D6AD62]"
            />
          </div>

          {PROMPTS.map((item, idx) => (
            <div key={item.key} className="space-y-2">
              <label
                htmlFor={`ref-${item.key}`}
                className="flex items-baseline gap-2.5 text-[#F7EBD5]"
              >
                <span className="text-[11px] font-mono text-[#D6AD62]">0{idx + 1}</span>
                <span className="font-editorial text-2xl font-normal">{item.question}</span>
              </label>
              <textarea
                id={`ref-${item.key}`}
                rows={3}
                maxLength={500}
                value={answers[item.key]}
                onChange={(e) => setAnswers((p) => ({ ...p, [item.key]: e.target.value }))}
                placeholder={item.placeholder}
                className="w-full px-4 py-3 bg-[#0D1322]/85 border border-[#F7EBD5]/16 text-[#F7EBD5] placeholder:text-[#F7EBD5]/30 focus:border-[#D6AD62] font-editorial text-lg leading-relaxed"
              />
            </div>
          ))}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <span className="inline-flex items-center gap-1.5 text-xs text-[#F7EBD5]/52">
              <Check className={`w-3.5 h-3.5 ${savedPing ? 'text-[#D6AD62]' : 'text-[#F7EBD5]/35'}`} />
              <span>{savedPing ? 'Saved locally' : 'Auto-saves in this browser'}</span>
            </span>
            <button
              type="button"
              onClick={handleClear}
              className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.18em] text-[#F7EBD5]/50 hover:text-[#D9A4AC] cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" /> Reset Reflection
            </button>
          </div>
        </div>

        {/* Live Keepsake Card Preview */}
        <aside className="lg:col-span-5 lg:sticky lg:top-24">
          <div className="relative rounded-3xl velvet-surface p-7 sm:p-8">
            <span className="pointer-events-none absolute top-2.5 left-2.5 w-5 h-5 border-t border-l border-[#D6AD62]" />
            <span className="pointer-events-none absolute top-2.5 right-2.5 w-5 h-5 border-t border-r border-[#D6AD62]" />
            <span className="pointer-events-none absolute bottom-2.5 left-2.5 w-5 h-5 border-b border-l border-[#D6AD62]" />
            <span className="pointer-events-none absolute bottom-2.5 right-2.5 w-5 h-5 border-b border-r border-[#D6AD62]" />

            <div className="text-center mb-6">
              <p className="text-[10px] uppercase tracking-[0.28em] text-[#D6AD62]">
                My 2026 Card
              </p>
              <h3 className="font-engraved text-3xl tracking-[0.12em] text-[#F7EBD5] mt-1">
                MY 2026
              </h3>
              {answers.authorName.trim() && (
                <p className="font-editorial italic text-base text-[#F7EBD5]/68 mt-1">
                  by {answers.authorName.trim()}
                </p>
              )}
            </div>

            <div className="space-y-3.5 text-sm">
              {PROMPTS.map((item) => (
                <div key={item.key} className="border-b border-[#D6AD62]/14 pb-2.5 last:border-b-0">
                  <p className="text-[10px] uppercase tracking-[0.18em] text-[#D6AD62]/85">
                    {item.question}
                  </p>
                  <p className="font-editorial text-base text-[#F7EBD5]/90 mt-1 line-clamp-2">
                    {answers[item.key].trim() || '—'}
                  </p>
                </div>
              ))}
            </div>

            <p className="text-center font-editorial italic text-sm text-[#D6AD62]/75 mt-5">
              “2027 is yours to write.”
            </p>
          </div>

          <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => void downloadReflectionCardPng(answers)}
              className="btn-gold-foil rounded-full inline-flex items-center justify-center gap-2 py-3.5 text-[11px] font-medium uppercase tracking-[0.18em] cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>Memory Card</span>
            </button>
            <button
              type="button"
              onClick={() => void downloadTikTokWrappedStoryPng(answers)}
              className="rounded-full inline-flex items-center justify-center gap-2 py-3.5 border border-[#D9A4AC]/55 bg-[#542B3D]/30 text-[#F7EBD5] text-[11px] uppercase tracking-[0.18em] hover:bg-[#542B3D]/55 cursor-pointer"
            >
              <Download className="w-4 h-4 text-[#D9A4AC]" />
              <span>9:16 TikTok / Reel</span>
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
}
