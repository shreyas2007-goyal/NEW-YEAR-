import type { PageRoute } from '../../types';

interface FooterProps {
  onNavigate: (route: PageRoute) => void;
  onReplayIntro: () => void;
}

export function Footer({ onNavigate, onReplayIntro }: FooterProps) {
  return (
    <footer className="relative z-10 border-t border-[#D6AD62]/18 bg-[#060810]/85 backdrop-blur-md pb-24 pt-14">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-8">
        <div>
          <div className="flex items-center gap-3">
            <span className="w-8 h-8 rounded-full border border-[#D6AD62]/55 bg-[#D6AD62]/10 flex items-center justify-center font-engraved text-xs text-[#D6AD62]">
              27
            </span>
            <p className="font-engraved text-lg tracking-[0.18em] text-[#F7EBD5]">
              A LETTER TO 2027
            </p>
          </div>
          <p className="mt-3 font-editorial italic text-xl text-[#D6AD62]/85">
            Made to be shared with someone who matters.
          </p>
          <p className="mt-2 text-[11px] text-[#F7EBD5]/42">
            Instrumental music by Kevin MacLeod (incompetech.com), CC BY 4.0.
          </p>
        </div>

        <div className="flex flex-wrap gap-x-6 gap-y-2.5 text-[11px] uppercase tracking-[0.18em] text-[#F7EBD5]/64">
          <button type="button" onClick={() => onNavigate('explore')} className="hover:text-[#D6AD62] cursor-pointer">
            Letters
          </button>
          <button type="button" onClick={() => onNavigate('create')} className="hover:text-[#D6AD62] cursor-pointer">
            Create &amp; QR
          </button>
          <button type="button" onClick={() => onNavigate('reflection')} className="hover:text-[#D6AD62] cursor-pointer">
            My 2026
          </button>
          <button type="button" onClick={() => onNavigate('gallery')} className="hover:text-[#D6AD62] cursor-pointer">
            Gallery
          </button>
          <button type="button" onClick={() => onNavigate('music')} className="hover:text-[#D6AD62] cursor-pointer">
            Music
          </button>
          <button type="button" onClick={onReplayIntro} className="hover:text-[#D6AD62] cursor-pointer">
            Replay Opening
          </button>
        </div>
      </div>
    </footer>
  );
}
