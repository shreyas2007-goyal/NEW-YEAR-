import { Play, Pause, SkipBack, SkipForward, Volume2, VolumeX } from 'lucide-react';
import { useMusic } from '../../audio/MusicContext';
import { formatDuration } from '../../lib/giftCompat';
import { AudioBars } from '../ui/AudioBars';

interface MiniMusicBarProps {
  onOpenLibrary: () => void;
}

export function MiniMusicBar({ onOpenLibrary }: MiniMusicBarProps) {
  const {
    currentTrack,
    isPlaying,
    currentTime,
    duration,
    isMuted,
    isDucked,
    togglePlay,
    prevTrack,
    nextTrack,
    seek,
    toggleMute,
  } = useMusic();

  if (!currentTrack) return null;

  const pct = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;

  return (
    <div className="fixed bottom-3 inset-x-3 sm:inset-x-auto sm:left-1/2 sm:-translate-x-1/2 sm:w-[min(680px,92vw)] z-30 pb-safe pointer-events-none">
      <div className="pointer-events-auto rounded-full velvet-surface overflow-hidden pl-3 pr-2 sm:px-5 h-14 flex items-center justify-between gap-2 sm:gap-3 relative">
        {/* Progress bar hairline tucked along bottom */}
        <div
          role="slider"
          aria-label="Audio progress"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(pct)}
          tabIndex={0}
          onClick={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            seek((e.clientX - rect.left) / rect.width);
          }}
          className="absolute bottom-0 inset-x-6 h-[2.5px] bg-[#F7EBD5]/12 cursor-pointer"
        >
          <div
            className="h-full rounded-full"
            style={{
              width: `${pct}%`,
              background: 'linear-gradient(90deg, #B58A42, #F7EBD5)',
            }}
          />
        </div>

        <button
          type="button"
          onClick={onOpenLibrary}
          className="flex items-center gap-3 min-w-0 text-left cursor-pointer group"
        >
          <div
            className={`w-9 h-9 rounded-full shrink-0 border border-[#D6AD62]/50 flex items-center justify-center ${
              isPlaying ? 'vinyl-spin' : 'vinyl-paused'
            }`}
            style={{
              background: `radial-gradient(circle, ${currentTrack.artworkAccent || '#D6AD62'}45 0%, #0C0E14 68%)`,
            }}
          >
            <span className="w-2 h-2 rounded-full bg-[#060810] border border-[#D6AD62]/70" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-medium text-[#F7EBD5] truncate group-hover:text-[#D6AD62] transition-colors flex items-center gap-2">
              <span className="truncate">{currentTrack.title}</span>
              {isPlaying && <AudioBars active={!isDucked} color="#D6AD62" size="sm" />}
            </p>
            <p className="hidden sm:block text-[10px] text-[#F7EBD5]/50 truncate">
              {isDucked ? 'Softened for voice reading…' : currentTrack.artist}
            </p>
          </div>
        </button>

        <div className="flex items-center gap-0.5 sm:gap-1.5 shrink-0">
          <span className="hidden md:inline text-[10px] font-mono text-[#F7EBD5]/48 mr-1.5">
            {formatDuration(currentTime)}
          </span>
          <button
            type="button"
            onClick={prevTrack}
            aria-label="Previous track"
            className="w-9 h-9 rounded-full flex items-center justify-center text-[#F7EBD5]/75 hover:text-[#D6AD62] cursor-pointer"
          >
            <SkipBack className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => void togglePlay()}
            aria-label={isPlaying ? 'Pause music' : 'Play music'}
            className="btn-gold-foil w-9 h-9 rounded-full flex items-center justify-center cursor-pointer"
          >
            {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 ml-0.5" />}
          </button>
          <button
            type="button"
            onClick={nextTrack}
            aria-label="Next track"
            className="w-9 h-9 rounded-full flex items-center justify-center text-[#F7EBD5]/75 hover:text-[#D6AD62] cursor-pointer"
          >
            <SkipForward className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={toggleMute}
            aria-label={isMuted ? 'Unmute' : 'Mute'}
            className="w-9 h-9 rounded-full flex items-center justify-center text-[#F7EBD5]/75 hover:text-[#D6AD62] cursor-pointer"
          >
            {isMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>
    </div>
  );
}
