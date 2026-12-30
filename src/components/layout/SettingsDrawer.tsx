import { AnimatePresence, motion } from 'framer-motion';
import { X, RotateCcw, Volume2, VolumeX, Sparkles, Upload } from 'lucide-react';
import { useRef } from 'react';
import { useSettings } from '../../context/SettingsContext';
import { useMusic } from '../../audio/MusicContext';
import { THEME_LIST } from '../../data/themes';

interface SettingsDrawerProps {
  onReplayIntro: () => void;
}

export function SettingsDrawer({ onReplayIntro }: SettingsDrawerProps) {
  const {
    settingsOpen,
    setSettingsOpen,
    activeTheme,
    setActiveTheme,
    reducedMotion,
    setReducedMotion,
    sfxEnabled,
    setSfxEnabled,
  } = useSettings();
  const {
    musicEnabled,
    setMusicEnabled,
    volume,
    setVolume,
    isMuted,
    toggleMute,
    tracks,
    currentTrack,
    selectAndPlay,
    sceneAudio,
    assignSceneTrack,
    addUserAudioFiles,
    countdownOffsetSec,
    setCountdownOffsetSec,
  } = useMusic();

  const countdownFileRef = useRef<HTMLInputElement | null>(null);
  const playable = tracks;

  return (
    <AnimatePresence>
      {settingsOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSettingsOpen(false)}
            className="fixed inset-0 z-[70] bg-[#080A12]/70 backdrop-blur-xs"
          />
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            className="fixed top-0 right-0 bottom-0 z-[75] w-full max-w-sm bg-[#0C1220] border-l border-[#D6AD62]/30 shadow-2xl flex flex-col"
            role="dialog"
            aria-modal="true"
            aria-label="Global music and experience settings"
          >
            <div className="flex items-center justify-between px-6 py-4 border-b border-[#D6AD62]/20">
              <div>
                <p className="text-[10px] uppercase tracking-[0.28em] text-[#D6AD62]">Saved on your device</p>
                <h3 className="font-editorial text-2xl text-[#F7EBD5]">Settings</h3>
              </div>
              <button
                type="button"
                onClick={() => setSettingsOpen(false)}
                aria-label="Close settings"
                className="p-2 border border-[#F7EBD5]/18 text-[#F7EBD5]/80 hover:border-[#D6AD62] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
              {/* Music Controls */}
              <section className="space-y-3">
                <p className="text-[10px] uppercase tracking-[0.24em] text-[#D6AD62]">
                  Audio &amp; Music
                </p>

                <label className="flex items-center justify-between text-sm text-[#F7EBD5] cursor-pointer">
                  <span>Background Music</span>
                  <input
                    type="checkbox"
                    checked={musicEnabled}
                    onChange={(e) => setMusicEnabled(e.target.checked)}
                    className="accent-[#D6AD62] w-4 h-4"
                  />
                </label>

                <label className="flex items-center justify-between text-sm text-[#F7EBD5] cursor-pointer">
                  <span>Sound Effects (Fireworks / Seal)</span>
                  <input
                    type="checkbox"
                    checked={sfxEnabled}
                    onChange={(e) => setSfxEnabled(e.target.checked)}
                    className="accent-[#D6AD62] w-4 h-4"
                  />
                </label>

                <div className="flex items-center gap-3 pt-1">
                  <button
                    type="button"
                    onClick={toggleMute}
                    aria-label={isMuted ? 'Unmute' : 'Mute'}
                    className="p-2 -ml-2 rounded-full text-[#D6AD62] cursor-pointer"
                  >
                    {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                  </button>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.02}
                    value={isMuted ? 0 : volume}
                    onChange={(e) => setVolume(Number(e.target.value))}
                    aria-label="Global volume"
                    className="flex-1 accent-[#D6AD62]"
                  />
                  <span className="text-xs text-[#F7EBD5]/65 w-9 text-right">
                    {Math.round((isMuted ? 0 : volume) * 100)}%
                  </span>
                </div>

                <div>
                  <label htmlFor="settings-track" className="block text-[10px] uppercase tracking-[0.18em] text-[#F7EBD5]/55 mb-1.5">
                    Active Track
                  </label>
                  <select
                    id="settings-track"
                    value={currentTrack?.id || ''}
                    onChange={(e) => void selectAndPlay(e.target.value, { force: true })}
                    className="w-full rounded-xl px-3 py-2 bg-[#080A12] border border-[#F7EBD5]/18 text-xs text-[#F7EBD5]"
                  >
                    {playable.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.title}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Dedicated Countdown (5-4-3-2-1) Track & Own-MP3 Picker */}
                <div className="pt-2 border-t border-[#F7EBD5]/10 space-y-2">
                  <label htmlFor="settings-countdown-track" className="block text-[10px] uppercase tracking-[0.18em] text-[#D6AD62]">
                    Countdown (5–1) Opening Song
                  </label>
                  <select
                    id="settings-countdown-track"
                    value={sceneAudio.countdown}
                    onChange={(e) => assignSceneTrack('countdown', e.target.value)}
                    className="w-full rounded-xl px-3 py-2 bg-[#080A12] border border-[#F7EBD5]/18 text-xs text-[#F7EBD5]"
                  >
                    {playable.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.title}
                      </option>
                    ))}
                  </select>
                  <input
                    ref={countdownFileRef}
                    type="file"
                    accept="audio/*,.mp3,.m4a,.wav,.ogg"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files;
                      if (f && f.length > 0) {
                        void addUserAudioFiles(f).then((added) => {
                          if (added.length > 0) {
                            assignSceneTrack('countdown', added[0].id);
                            void selectAndPlay(added[0].id, { force: true });
                          }
                        });
                      }
                      e.target.value = '';
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => countdownFileRef.current?.click()}
                    className="rounded-full w-full inline-flex items-center justify-center gap-1.5 py-2 border border-[#D9A4AC]/45 text-[10px] uppercase tracking-[0.16em] text-[#F7EBD5] hover:bg-[#542B3D]/40 cursor-pointer"
                  >
                    <Upload className="w-3 h-3 text-[#D9A4AC]" />
                    <span>Upload My Countdown MP3</span>
                  </button>
                  <div className="pt-1">
                    <div className="flex items-center justify-between text-[10px] uppercase tracking-[0.16em] text-[#F7EBD5]/58 mb-1">
                      <span>Beat Sync Start Offset</span>
                      <span className="text-[#D6AD62] font-mono">{countdownOffsetSec}s</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={120}
                      step={1}
                      value={countdownOffsetSec}
                      onChange={(e) => setCountdownOffsetSec(Number(e.target.value))}
                      aria-label="Countdown audio start offset in seconds"
                      className="w-full accent-[#D6AD62]"
                    />
                    <p className="text-[10px] text-[#F7EBD5]/42 mt-0.5">
                      Cue your uploaded MP3 (e.g., As It Was) so the drop hits at zero.
                    </p>
                  </div>
                </div>
              </section>

              <div className="gilt-rule" />

              {/* Default Letter Theme */}
              <section className="space-y-2.5">
                <p className="text-[10px] uppercase tracking-[0.24em] text-[#D6AD62]">
                  Default Stationery Theme
                </p>
                <div className="space-y-1.5">
                  {THEME_LIST.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setActiveTheme(t.id)}
                      className={`rounded-xl w-full flex items-center gap-3 px-3 py-2 border text-left cursor-pointer ${
                        activeTheme === t.id
                          ? 'border-[#D6AD62] bg-[#D6AD62]/15 text-[#F7EBD5]'
                          : 'border-[#F7EBD5]/12 text-[#F7EBD5]/75 hover:border-[#D6AD62]/45'
                      }`}
                    >
                      <div className="flex">
                        {t.previewSwatch.map((hex, i) => (
                          <span
                            key={i}
                            className="w-3 h-4 border border-white/15"
                            style={{ backgroundColor: hex }}
                          />
                        ))}
                      </div>
                      <span className="text-xs">{t.name}</span>
                    </button>
                  ))}
                </div>
              </section>

              <div className="gilt-rule" />

              {/* Motion & Replay */}
              <section className="space-y-3">
                <p className="text-[10px] uppercase tracking-[0.24em] text-[#D6AD62]">
                  Motion &amp; Opening
                </p>
                <label className="flex items-center justify-between text-sm text-[#F7EBD5] cursor-pointer">
                  <span>Reduced Motion</span>
                  <input
                    type="checkbox"
                    checked={reducedMotion}
                    onChange={(e) => setReducedMotion(e.target.checked)}
                    className="accent-[#D6AD62] w-4 h-4"
                  />
                </label>

                <button
                  type="button"
                  onClick={() => {
                    setSettingsOpen(false);
                    onReplayIntro();
                  }}
                  className="rounded-full w-full inline-flex items-center justify-center gap-2 py-2.5 border border-[#D6AD62]/50 text-xs uppercase tracking-[0.2em] text-[#F7EBD5] hover:bg-[#D6AD62] hover:text-[#080A12] transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" /> Replay Cinematic Opening
                </button>
              </section>

              <div className="p-3.5 bg-[#080A12]/65 border border-[#F7EBD5]/10 text-[11px] text-[#F7EBD5]/55 flex gap-2">
                <Sparkles className="w-4 h-4 text-[#D6AD62] shrink-0 mt-0.5" />
                <span>
                  Preferences persist during your session and on this device so audio continues smoothly across pages.
                </span>
              </div>
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
