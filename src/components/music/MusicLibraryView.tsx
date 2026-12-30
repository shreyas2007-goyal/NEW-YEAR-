import { useMemo, useRef, useState } from 'react';
import {
  Search,
  Play,
  Pause,
  Heart,
  Upload,
  Music2,
  Trash2,
  SlidersHorizontal,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
  Check,
  Disc3,
} from 'lucide-react';
import { motion } from 'framer-motion';
import type { MusicCategoryId } from '../../types';
import { MUSIC_CATEGORIES, SCENE_AUDIO_SLOTS } from '../../data/musicCatalog';
import { useMusic } from '../../audio/MusicContext';
import { formatDuration } from '../../lib/giftCompat';
import { AudioBars } from '../ui/AudioBars';
import { SpotlightSurface } from '../ui/SpotlightSurface';

export function MusicLibraryView() {
  const {
    tracks,
    currentTrack,
    isPlaying,
    volume,
    isMuted,
    currentTime,
    duration,
    favourites,
    sceneAudio,
    selectAndPlay,
    togglePlay,
    nextTrack,
    prevTrack,
    seek,
    setVolume,
    toggleMute,
    toggleFavourite,
    assignSceneTrack,
    addUserAudioFiles,
    removeUserTrack,
  } = useMusic();

  const [category, setCategory] = useState<MusicCategoryId | 'all' | 'favourites'>('all');
  const [search, setSearch] = useState('');
  const [showSceneRouter, setShowSceneRouter] = useState(false);
  const [uploadMsg, setUploadMsg] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tracks.filter((t) => {
      if (category === 'favourites' && !favourites.includes(t.id)) return false;
      if (category !== 'all' && category !== 'favourites' && t.category !== category) return false;
      if (!q) return true;
      return (
        t.title.toLowerCase().includes(q) ||
        t.artist.toLowerCase().includes(q) ||
        t.mood.toLowerCase().includes(q) ||
        (t.instruments || '').toLowerCase().includes(q)
      );
    });
  }, [tracks, category, search, favourites]);

  const handleFiles = async (files: FileList | File[]) => {
    const added = await addUserAudioFiles(files);
    if (added.length > 0) {
      setCategory('personal');
      setUploadMsg(
        `Saved "${added[0].title}"${added.length > 1 ? ` + ${added.length - 1} more` : ''} in your browser library — it plays straight inside the site!`
      );
      void selectAndPlay(added[0].id, { force: true });
      window.setTimeout(() => setUploadMsg(null), 5000);
    }
  };

  const progressPct = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-6 sm:py-16">
      {/* Header */}
      <div className="text-center max-w-2xl mx-auto mb-6 sm:mb-10">
        <p className="text-[11px] uppercase tracking-[0.3em] text-[#D6AD62] mb-3">
          Music
        </p>
        <h2 className="font-editorial text-5xl sm:text-6xl font-light text-[#F7EBD5]">
          Songs &amp; Tunes
        </h2>
        <p className="mt-3 text-sm sm:text-base text-[#F7EBD5]/70 leading-relaxed">
          Everything here plays right in the browser. Sitar, flute, piano, harp, upbeat tracks, or upload your own MP3.
        </p>
      </div>

      {/* Spinning Vinyl Hero Player */}
      {currentTrack && (
        <SpotlightSurface className="velvet-surface rounded-3xl p-6 sm:p-9 mb-8">
          <div className="flex flex-col md:flex-row md:items-center gap-7">
            {/* Animated Engraved Gold Vinyl Record */}
            <div className="relative w-32 h-32 sm:w-40 sm:h-40 shrink-0 mx-auto md:mx-0">
              <div
                className={`w-full h-full rounded-full border border-[#D6AD62]/40 shadow-[0_18px_45px_rgba(0,0,0,0.65)] flex items-center justify-center ${
                  isPlaying ? 'vinyl-spin' : 'vinyl-paused'
                }`}
                style={{
                  background:
                    'repeating-radial-gradient(circle at center, #0C0D12 0px, #0C0D12 3px, #161822 4px, #0B0C10 6px)',
                }}
              >
                <div
                  className="w-16 h-16 sm:w-20 sm:h-20 rounded-full border-2 border-[#D6AD62]/65 flex flex-col items-center justify-center text-center px-2"
                  style={{
                    background: `radial-gradient(circle at 30% 30%, ${currentTrack.artworkAccent || '#D6AD62'}66, ${currentTrack.artworkColor || '#1C1420'} 78%)`,
                  }}
                >
                  <span className="font-engraved text-[9px] tracking-[0.14em] text-[#F7EBD5] leading-tight">
                    2027
                  </span>
                  <span className="w-3 h-3 rounded-full bg-[#060810] border border-[#D6AD62]/70 mt-1" />
                </div>
              </div>
              <span
                className="pointer-events-none absolute -top-2 -right-2 w-8 h-8 rounded-full bg-[#0A0F1B] border border-[#D6AD62]/45 flex items-center justify-center"
                aria-hidden="true"
              >
                <AudioBars active={isPlaying} color="#D6AD62" size="sm" />
              </span>
            </div>

            <div className="flex-1 min-w-0 text-center md:text-left">
              <p className="text-[10px] uppercase tracking-[0.26em] text-[#D6AD62]">
                {currentTrack.isUserUpload
                  ? 'Your Audio'
                  : currentTrack.playbackSource === 'synth'
                    ? 'Instrumental'
                    : 'Now Playing'}
              </p>
              <h3 className="font-editorial text-3xl sm:text-4xl text-[#F7EBD5] mt-1 truncate">
                {currentTrack.title}
              </h3>
              <p className="text-sm text-[#F7EBD5]/68 truncate">{currentTrack.artist}</p>
              {currentTrack.instruments && (
                <p className="text-xs text-[#D6AD62]/80 mt-1 truncate">
                  {currentTrack.instruments}
                </p>
              )}

              {/* Scrub Bar */}
              <div className="mt-5 flex items-center gap-3">
                <span className="text-[11px] font-mono text-[#F7EBD5]/58 w-9 text-left">
                  {formatDuration(currentTime)}
                </span>
                <div
                  role="slider"
                  aria-label="Track progress"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={Math.round(progressPct)}
                  tabIndex={0}
                  onClick={(e) => {
                    const rect = e.currentTarget.getBoundingClientRect();
                    seek((e.clientX - rect.left) / rect.width);
                  }}
                  className="flex-1 h-2 rounded-full bg-[#F7EBD5]/12 cursor-pointer relative overflow-hidden"
                >
                  <div
                    className="absolute inset-y-0 left-0 rounded-full"
                    style={{
                      width: `${progressPct}%`,
                      background: 'linear-gradient(90deg, #B58A42, #F7EBD5)',
                    }}
                  />
                </div>
                <span className="text-[11px] font-mono text-[#F7EBD5]/58 w-9 text-right">
                  {formatDuration(duration)}
                </span>
              </div>
            </div>

            {/* Playback & Volume Controls */}
            <div className="flex flex-col items-center md:items-end gap-4 shrink-0">
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={prevTrack}
                  aria-label="Previous track"
                  className="w-10 h-10 rounded-full border border-[#F7EBD5]/18 flex items-center justify-center text-[#F7EBD5]/85 hover:border-[#D6AD62] cursor-pointer"
                >
                  <SkipBack className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => void togglePlay()}
                  aria-label={isPlaying ? 'Pause' : 'Play'}
                  className="btn-gold-foil w-14 h-14 rounded-full flex items-center justify-center cursor-pointer"
                >
                  {isPlaying ? <Pause className="w-6 h-6" /> : <Play className="w-6 h-6 ml-0.5" />}
                </button>
                <button
                  type="button"
                  onClick={nextTrack}
                  aria-label="Next track"
                  className="w-10 h-10 rounded-full border border-[#F7EBD5]/18 flex items-center justify-center text-[#F7EBD5]/85 hover:border-[#D6AD62] cursor-pointer"
                >
                  <SkipForward className="w-4 h-4" />
                </button>
              </div>

              <div className="flex items-center gap-2 w-36">
                <button
                  type="button"
                  onClick={toggleMute}
                  aria-label={isMuted ? 'Unmute' : 'Mute'}
                  className="p-2 -ml-2 rounded-full text-[#D6AD62] cursor-pointer"
                >
                  {isMuted || volume === 0 ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                </button>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.02}
                  value={isMuted ? 0 : volume}
                  onChange={(e) => setVolume(Number(e.target.value))}
                  aria-label="Volume"
                  className="flex-1 accent-[#D6AD62]"
                />
              </div>
            </div>
          </div>
        </SpotlightSurface>
      )}

      {/* Prominent Drag-and-Drop Personal Upload Banner */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          if (e.dataTransfer.files) void handleFiles(e.dataTransfer.files);
        }}
        className={`rounded-2xl border border-dashed p-5 sm:p-6 mb-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors ${
          dragOver
            ? 'border-[#D6AD62] bg-[#D6AD62]/14'
            : 'border-[#D6AD62]/35 bg-[#10182B]/45'
        }`}
      >
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-[#D6AD62]/15 border border-[#D6AD62]/40 flex items-center justify-center shrink-0">
            <Disc3 className="w-6 h-6 text-[#D6AD62]" />
          </div>
          <div>
            <p className="font-editorial text-2xl text-[#F7EBD5]">
              Have your own song?
            </p>
            <p className="text-xs text-[#F7EBD5]/62 mt-0.5">
              Drop any MP3, M4A, WAV, or OGG file here. It stays saved on your device so you can play it anytime or use it for the countdown.
            </p>
          </div>
        </div>
        <input
          ref={fileInputRef}
          type="file"
          accept="audio/*,.mp3,.m4a,.wav,.ogg,.aac"
          multiple
          onChange={(e) => {
            if (e.target.files) void handleFiles(e.target.files);
            e.target.value = '';
          }}
          className="hidden"
        />
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="btn-gold-foil rounded-full inline-flex items-center justify-center gap-2 px-5 py-2.5 text-xs font-medium uppercase tracking-[0.18em] shrink-0 cursor-pointer"
        >
          <Upload className="w-3.5 h-3.5" /> Add My Audio
        </button>
      </div>

      {uploadMsg && (
        <div className="mb-6 rounded-xl px-4 py-3 border border-[#D6AD62]/45 bg-[#D6AD62]/12 text-xs text-[#F7EBD5] flex items-center gap-2">
          <Check className="w-4 h-4 text-[#D6AD62]" /> {uploadMsg}
        </div>
      )}

      {/* Search + Scene Router */}
      <div className="flex flex-col sm:flex-row gap-3 mb-5">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#D6AD62]/75 absolute left-4 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search songs, instruments (sitar, piano), or mood…"
            className="w-full rounded-full pl-11 pr-4 py-2.5 bg-[#0D1322]/85 border border-[#F7EBD5]/15 text-sm text-[#F7EBD5] placeholder:text-[#F7EBD5]/35 focus:border-[#D6AD62]"
          />
        </div>
        <button
          type="button"
          onClick={() => setShowSceneRouter((s) => !s)}
          className={`rounded-full inline-flex items-center justify-center gap-2 px-5 py-2.5 border text-xs uppercase tracking-[0.16em] cursor-pointer transition-colors ${
            showSceneRouter
              ? 'border-[#D6AD62] bg-[#D6AD62]/18 text-[#F7EBD5]'
              : 'border-[#F7EBD5]/18 bg-[#0D1322]/70 text-[#F7EBD5]/82 hover:border-[#D6AD62]/55'
          }`}
        >
          <SlidersHorizontal className="w-3.5 h-3.5 text-[#D6AD62]" /> Scene Music (9 Slots)
        </button>
      </div>

      {/* Scene Router */}
      {showSceneRouter && (
        <div className="mb-7 velvet-surface rounded-2xl p-6">
          <p className="text-[11px] uppercase tracking-[0.24em] text-[#D6AD62] mb-1">
            Music for Each Moment
          </p>
          <p className="text-xs text-[#F7EBD5]/62 mb-5">
            Pick which song plays on the countdown, fireworks, and each type of letter.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {SCENE_AUDIO_SLOTS.map((slot) => (
              <div key={slot.id} className="rounded-xl bg-[#080A12]/65 border border-[#F7EBD5]/12 p-3.5">
                <label className="block text-xs font-medium text-[#F7EBD5]">{slot.label}</label>
                <p className="text-[10px] text-[#F7EBD5]/48 mb-2">{slot.hint}</p>
                <select
                  value={sceneAudio[slot.id]}
                  onChange={(e) => assignSceneTrack(slot.id, e.target.value)}
                  className="w-full rounded-lg px-2.5 py-1.5 bg-[#0D1322] border border-[#F7EBD5]/18 text-xs text-[#F7EBD5]"
                >
                  {tracks.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.title}
                    </option>
                  ))}
                </select>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Category Pills */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-2 mb-6 sm:mb-7">
        {MUSIC_CATEGORIES.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => setCategory(cat.id)}
            className={`rounded-full px-4 py-1.5 text-[11px] uppercase tracking-[0.15em] border whitespace-nowrap transition-all cursor-pointer ${
              category === cat.id
                ? 'border-[#D6AD62] bg-[#D6AD62] text-[#080A12] font-medium'
                : 'border-[#F7EBD5]/14 bg-[#0D1322]/55 text-[#F7EBD5]/76 hover:border-[#D6AD62]/50 hover:text-[#F7EBD5]'
            }`}
          >
            {cat.label}
          </button>
        ))}
      </div>

      {/* Playable Track Cards */}
      {filtered.length === 0 ? (
        <div className="velvet-surface rounded-2xl py-16 text-center px-6">
          <Music2 className="w-8 h-8 text-[#D6AD62]/60 mx-auto mb-3" />
          <p className="font-editorial text-2xl text-[#F7EBD5]/90">No tracks in this view yet.</p>
          <p className="text-xs text-[#F7EBD5]/55 mt-2">
            {category === 'personal'
              ? 'Upload your own Bollywood, Hollywood, or personal MP3 using the button above.'
              : 'Try clearing your search or picking another mood.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((track, idx) => {
            const active = currentTrack?.id === track.id;
            const fav = favourites.includes(track.id);

            return (
              <motion.article
                key={track.id}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, delay: Math.min(idx * 0.03, 0.35) }}
                className={`group rounded-2xl p-4 border backdrop-blur-md transition-all flex items-center gap-4 ${
                  active
                    ? 'border-[#D6AD62]/80 bg-gradient-to-r from-[#1A2238]/92 to-[#231624]/82 shadow-[0_14px_40px_rgba(214,173,98,0.16)]'
                    : 'border-[#F7EBD5]/12 bg-[#0D1322]/65 hover:border-[#D6AD62]/45 hover:bg-[#121A2E]/78'
                }`}
              >
                <button
                  type="button"
                  onClick={() => {
                    if (active) void togglePlay();
                    else void selectAndPlay(track.id, { force: true });
                  }}
                  aria-label={active && isPlaying ? `Pause ${track.title}` : `Play ${track.title}`}
                  className="relative w-14 h-14 rounded-2xl shrink-0 flex items-center justify-center border border-[#D6AD62]/45 transition-transform group-hover:scale-105 cursor-pointer"
                  style={{
                    background: `radial-gradient(circle at 30% 30%, ${track.artworkAccent || '#D6AD62'}45, ${track.artworkColor || '#0E1424'} 78%)`,
                  }}
                >
                  {active && isPlaying ? (
                    <AudioBars active color="#F7EBD5" size="md" />
                  ) : (
                    <Play className="w-5 h-5 text-[#F7EBD5] ml-0.5" />
                  )}
                </button>

                <div
                  className="flex-1 min-w-0 cursor-pointer"
                  onClick={() => {
                    if (active) void togglePlay();
                    else void selectAndPlay(track.id, { force: true });
                  }}
                >
                  <div className="flex items-center gap-2">
                    <h4 className="font-editorial text-2xl text-[#F7EBD5] leading-snug truncate">
                      {track.title}
                    </h4>
                  </div>
                  <p className="text-xs text-[#F7EBD5]/62 truncate">{track.artist}</p>
                  <p className="text-[11px] text-[#D6AD62]/85 mt-1 truncate">
                    {track.mood} · {formatDuration(track.durationSec)}
                  </p>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  {track.isUserUpload && (
                    <button
                      type="button"
                      onClick={() => {
                        assignSceneTrack('countdown', track.id);
                        setUploadMsg(`"${track.title}" is now set as your 5–4–3–2–1 Countdown song! Click Replay Opening to hear it.`);
                        window.setTimeout(() => setUploadMsg(null), 5000);
                      }}
                      className="rounded-full px-2.5 py-1 text-[9px] uppercase tracking-[0.14em] border border-[#D6AD62]/45 text-[#D6AD62] hover:bg-[#D6AD62] hover:text-[#080A12] transition-colors cursor-pointer mr-1"
                    >
                      Set 5–1
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => toggleFavourite(track.id)}
                    aria-label={fav ? 'Remove from saved' : 'Save track'}
                    className="p-2 rounded-full text-[#F7EBD5]/55 hover:text-[#D9A4AC] cursor-pointer"
                  >
                    <Heart className={`w-4 h-4 ${fav ? 'fill-[#D9A4AC] text-[#D9A4AC]' : ''}`} />
                  </button>
                  {track.isUserUpload && (
                    <button
                      type="button"
                      onClick={() => removeUserTrack(track.id)}
                      aria-label="Remove uploaded track"
                      className="p-2 rounded-full text-[#F7EBD5]/45 hover:text-[#D9A4AC] cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </motion.article>
            );
          })}
        </div>
      )}

      {/* Honest Licensing Attribution Footer */}
      <p className="mt-10 text-center text-[11px] text-[#F7EBD5]/44 max-w-2xl mx-auto leading-relaxed">
        Built-in instrumental tracks by Kevin MacLeod (incompetech.com), CC BY 4.0.
      </p>
    </div>
  );
}
