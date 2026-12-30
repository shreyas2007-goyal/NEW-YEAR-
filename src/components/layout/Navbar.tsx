import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Menu, X, SlidersHorizontal, Music2 } from 'lucide-react';
import type { PageRoute } from '../../types';
import { useMusic } from '../../audio/MusicContext';
import { useSettings } from '../../context/SettingsContext';
import { AudioBars } from '../ui/AudioBars';

interface NavbarProps {
  activeRoute: PageRoute;
  onNavigate: (route: PageRoute) => void;
}

const NAV_ITEMS: Array<{ route: PageRoute; label: string }> = [
  { route: 'home', label: 'Home' },
  { route: 'explore', label: 'Letters' },
  { route: 'create', label: 'Create' },
  { route: 'reflection', label: 'My 2026' },
  { route: 'gallery', label: 'Gallery' },
  { route: 'music', label: 'Music' },
];

export function Navbar({ activeRoute, onNavigate }: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { isPlaying, togglePlay } = useMusic();
  const { setSettingsOpen } = useSettings();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const handleNav = (route: PageRoute) => {
    onNavigate(route);
    setMobileOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <header
      className={`sticky top-0 z-40 transition-all duration-300 ${
        scrolled
          ? 'py-2 bg-[#060810]/78 backdrop-blur-xl border-b border-[#D6AD62]/16'
          : 'py-3 bg-gradient-to-b from-[#060810]/90 to-transparent border-b border-transparent'
      }`}
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
        {/* Monogram Brand */}
        <button
          type="button"
          onClick={() => handleNav('home')}
          className="flex items-center gap-2.5 text-left group cursor-pointer shrink-0"
        >
          <span className="w-8 h-8 rounded-full border border-[#D6AD62]/55 bg-[#D6AD62]/10 flex items-center justify-center text-[#D6AD62] font-engraved text-xs transition-transform group-hover:scale-105">
            27
          </span>
          <span className="font-engraved text-xs sm:text-sm tracking-[0.18em] text-[#F7EBD5] block">
            A LETTER TO 2027
          </span>
        </button>

        {/* Centered Floating Pill Nav (Desktop) */}
        <nav
          aria-label="Main navigation"
          className="hidden lg:flex items-center gap-1 rounded-full border border-[#D6AD62]/20 bg-[#0B1120]/70 backdrop-blur-md px-2 py-1"
        >
          {NAV_ITEMS.map((item) => {
            const active = activeRoute === item.route;
            return (
              <button
                key={item.route}
                type="button"
                onClick={() => handleNav(item.route)}
                className={`relative rounded-full px-4 py-1.5 text-[11px] uppercase tracking-[0.16em] transition-colors cursor-pointer ${
                  active ? 'text-[#080A12] font-medium' : 'text-[#F7EBD5]/76 hover:text-[#F7EBD5]'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="nav-active-pill"
                    transition={{ type: 'spring', stiffness: 360, damping: 32 }}
                    className="absolute inset-0 rounded-full bg-gradient-to-r from-[#C89C4E] to-[#E9CF98]"
                  />
                )}
                <span className="relative z-10">{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Right Controls */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => void togglePlay()}
            aria-label={isPlaying ? 'Pause music' : 'Play music'}
            className={`rounded-full inline-flex items-center gap-2 px-3.5 py-2 border text-[10px] uppercase tracking-[0.16em] transition-all cursor-pointer ${
              isPlaying
                ? 'border-[#D6AD62] bg-[#D6AD62]/15 text-[#D6AD62]'
                : 'border-[#F7EBD5]/18 bg-[#0B1120]/60 text-[#F7EBD5]/82 hover:border-[#D6AD62]/55'
            }`}
          >
            {isPlaying ? (
              <AudioBars active color="#D6AD62" size="sm" />
            ) : (
              <Music2 className="w-3.5 h-3.5 text-[#D6AD62]" />
            )}
            <span className="hidden sm:inline">{isPlaying ? 'Sound On' : 'Play Music'}</span>
          </button>

          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            aria-label="Open theme and experience settings"
            className="w-9 h-9 rounded-full border border-[#F7EBD5]/18 bg-[#0B1120]/60 flex items-center justify-center text-[#F7EBD5]/82 hover:border-[#D6AD62]/60 hover:text-[#D6AD62] transition-colors cursor-pointer"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((o) => !o)}
            aria-label="Toggle navigation menu"
            className="lg:hidden w-9 h-9 rounded-full border border-[#F7EBD5]/18 bg-[#0B1120]/60 flex items-center justify-center text-[#F7EBD5]/85 cursor-pointer"
          >
            {mobileOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer — floating overlay so opening menu never pushes page content down */}
      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileOpen(false)}
              className="lg:hidden fixed inset-0 top-[56px] bg-[#060810]/60 backdrop-blur-[2px] z-30"
              aria-hidden="true"
            />
            <motion.nav
              initial={{ opacity: 0, y: -8, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8, scale: 0.98 }}
              transition={{ duration: 0.2 }}
              className="lg:hidden absolute inset-x-4 top-full mt-2 z-40 rounded-2xl border border-[#D6AD62]/30 bg-[#0A0F1D]/96 backdrop-blur-xl shadow-[0_24px_70px_rgba(0,0,0,0.82)] overflow-hidden"
              aria-label="Mobile navigation"
            >
              <div className="p-2 flex flex-col gap-1">
                {NAV_ITEMS.map((item) => {
                  const active = activeRoute === item.route;
                  return (
                    <button
                      key={item.route}
                      type="button"
                      onClick={() => handleNav(item.route)}
                      className={`rounded-xl px-4 py-3 text-left text-xs uppercase tracking-[0.2em] cursor-pointer ${
                        active
                          ? 'bg-[#D6AD62]/20 text-[#D6AD62] font-medium'
                          : 'text-[#F7EBD5]/88 hover:bg-white/5'
                      }`}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>
            </motion.nav>
          </>
        )}
      </AnimatePresence>
    </header>
  );
}
