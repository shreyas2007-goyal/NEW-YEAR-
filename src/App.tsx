import { Suspense, lazy, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import type { LetterCategoryId, PageRoute, PhotoFrameId, ThemeId } from './types';
import { MusicProvider, useMusic } from './audio/MusicContext';
import { SettingsProvider } from './context/SettingsContext';
import { ScrollProgress } from './components/ui/ScrollProgress';
import { CursorSparkles } from './components/cinema/CursorSparkles';
import {
  extractGreetingNameFromUrl,
  extractLetterTokenFromUrl,
} from './lib/giftCompat';
import { purgeAllCreatorLocalData, purgeLegacyPublishedHistory } from './lib/drafts';
import { OpeningExperience } from './components/cinema/OpeningExperience';
import { AmbientStars } from './components/cinema/AmbientStars';
const Midnight3DWorld = lazy(() =>
  import('./components/cinema/Midnight3DWorld').then((m) => ({ default: m.Midnight3DWorld }))
);
import { Navbar } from './components/layout/Navbar';
import { MiniMusicBar } from './components/layout/MiniMusicBar';
import { SettingsDrawer } from './components/layout/SettingsDrawer';
import { Footer } from './components/layout/Footer';
import { HomePage } from './pages/HomePage';
import { ExploreLettersPage } from './pages/ExploreLettersPage';
import { LetterCreator } from './components/creator/LetterCreator';
import { My2026View } from './components/reflection/My2026View';
import { MemoriesGalleryView } from './components/gallery/MemoriesGalleryView';
import { MusicLibraryView } from './components/music/MusicLibraryView';
import { LockedLetterView } from './components/receiver/LockedLetterView';

function AppShell() {
  const { isPlaying } = useMusic();
  const [letterToken, setLetterToken] = useState<string | null>(() =>
    extractLetterTokenFromUrl()
  );
  const [greetingName, setGreetingName] = useState<string | null>(() =>
    extractGreetingNameFromUrl()
  );
  const [showOpening, setShowOpening] = useState<boolean>(() => {
    // Receivers scanning a private QR go straight to the locked-envelope verification gate
    return !extractLetterTokenFromUrl();
  });
  const [activeRoute, setActiveRoute] = useState<PageRoute>(() =>
    extractLetterTokenFromUrl() ? 'locked' : 'home'
  );
  const [exploreCategory, setExploreCategory] = useState<LetterCategoryId>('deep-love');
  const [creatorTheme, setCreatorTheme] = useState<ThemeId | undefined>(undefined);
  const [creatorFrame, setCreatorFrame] = useState<PhotoFrameId | undefined>(undefined);

  // Purge any leftover published-letter history from older sessions on mount
  useEffect(() => {
    purgeLegacyPublishedHistory();
  }, []);

  // Sync browser back/forward for `/l/:token`
  useEffect(() => {
    const onPop = () => {
      const tok = extractLetterTokenFromUrl();
      if (tok) {
        setLetterToken(tok);
        setActiveRoute('locked');
        setShowOpening(false);
      } else {
        setLetterToken(null);
        setGreetingName(extractGreetingNameFromUrl());
        setActiveRoute('home');
      }
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const navigate = (route: PageRoute) => {
    if (route !== 'locked' && letterToken) {
      setLetterToken(null);
      setGreetingName(null);
      window.history.replaceState({}, '', '/');
    }
    setActiveRoute(route);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openLockedPreview = (token: string) => {
    setLetterToken(token);
    setActiveRoute('locked');
    setShowOpening(false);
    window.history.pushState({}, '', `/l/${encodeURIComponent(token)}`);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const replayOpening = () => {
    setShowOpening(true);
  };

  return (
    <div className="relative min-h-[100svh] text-[#F7EBD5] flex flex-col overflow-x-clip">
      {/* Subtle organic grain & shimmering scroll progress */}
      <div className="grain-overlay" aria-hidden="true" />
      <ScrollProgress />
      <CursorSparkles />

      {/* Warm drifting atmospheric candlelit bokeh orbs */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden z-0" aria-hidden="true">
        <div className="ambient-orb-gold absolute -top-28 -left-24 w-[520px] h-[520px] rounded-full blur-3xl" />
        <div className="ambient-orb-rose absolute top-[38%] -right-32 w-[560px] h-[560px] rounded-full blur-3xl" />
        <div className="ambient-orb-navy absolute -bottom-28 left-[28%] w-[640px] h-[640px] rounded-full blur-3xl" />
      </div>

      {/* Real-time 3D WebGL Scroll World behind HomePage, gentle starfield on inner pages */}
      {!showOpening && activeRoute === 'home' ? (
        <Suspense fallback={<AmbientStars />}>
          <Midnight3DWorld isMusicPlaying={isPlaying} />
        </Suspense>
      ) : (
        !showOpening && <AmbientStars />
      )}

      {/* Three Reveals -> Countdown -> Fireworks Opening Sequence */}
      <AnimatePresence>
        {showOpening && (
          <motion.div
            key="opening-overlay"
            initial={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
            className="fixed inset-0 z-50"
          >
            <OpeningExperience
              receiverName={greetingName}
              onComplete={() => setShowOpening(false)}
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Responsive Application */}
      <div className="relative z-10 flex flex-col flex-1">
        {/* Hide full creator portal Navbar for receivers opening a private shared link (/l/:token) */}
        {activeRoute !== 'locked' && (
          <Navbar activeRoute={activeRoute} onNavigate={navigate} />
        )}

        <main className={activeRoute === 'locked' ? 'flex-1' : 'flex-1 pb-16'}>
          <AnimatePresence mode="wait">
            <motion.div
              key={`${activeRoute}-${letterToken || ''}`}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.32 }}
            >
              {activeRoute === 'locked' && letterToken && (
                <LockedLetterView
                  token={letterToken}
                  onExit={() => navigate('home')}
                  onCreateOwn={() => {
                    purgeAllCreatorLocalData();
                    setGreetingName(null);
                    navigate('create');
                  }}
                  onVerifiedGreeting={(name) => setGreetingName(name)}
                />
              )}

              {activeRoute === 'home' && (
                <HomePage
                  receiverName={greetingName}
                  onNavigate={navigate}
                  onOpenSampleCategory={(cat) => {
                    setExploreCategory(cat);
                    navigate('explore');
                  }}
                  onReplayIntro={replayOpening}
                />
              )}

              {activeRoute === 'explore' && (
                <ExploreLettersPage
                  initialCategory={exploreCategory}
                  onWriteSimilar={(themeId) => {
                    setCreatorTheme(themeId);
                    navigate('create');
                  }}
                />
              )}

              {activeRoute === 'create' && (
                <LetterCreator
                  onPreviewReceiver={openLockedPreview}
                  initialThemeId={creatorTheme}
                  initialFrameId={creatorFrame}
                />
              )}

              {activeRoute === 'reflection' && <My2026View />}

              {activeRoute === 'gallery' && (
                <MemoriesGalleryView
                  onUseTheme={(themeId) => {
                    setCreatorTheme(themeId);
                    navigate('create');
                  }}
                  onUseFrame={(frameId) => {
                    setCreatorFrame(frameId);
                    navigate('create');
                  }}
                />
              )}

              {activeRoute === 'music' && <MusicLibraryView />}
            </motion.div>
          </AnimatePresence>
        </main>

        {activeRoute !== 'locked' && (
          <Footer onNavigate={navigate} onReplayIntro={replayOpening} />
        )}
      </div>

      {/* Persistent Global Mini Music Player (Portal views only — locked keepsake stays pure) */}
      {!showOpening && activeRoute !== 'locked' && (
        <MiniMusicBar onOpenLibrary={() => navigate('music')} />
      )}

      {/* Global Settings Drawer */}
      <SettingsDrawer onReplayIntro={replayOpening} />
    </div>
  );
}

export default function App() {
  return (
    <SettingsProvider>
      <MusicProvider>
        <AppShell />
      </MusicProvider>
    </SettingsProvider>
  );
}
