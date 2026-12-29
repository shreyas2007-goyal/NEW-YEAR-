import { useEffect, useRef, useState } from 'react';
import { Play, Pause, Square, Mic, Volume2, ChevronDown } from 'lucide-react';
import {
  getRankedVoices,
  isVoiceSupported,
  voiceReader,
  type RankedVoiceOption,
} from '../../audio/voiceReader';
import { useMusic } from '../../audio/MusicContext';
import { AudioBars } from '../ui/AudioBars';

interface VoiceReadBarProps {
  paragraphs: string[];
  voiceNoteUrl?: string;
  defaultVoiceName?: string;
  defaultRate?: number;
  defaultPitch?: number;
  accentColor?: string;
  isDark?: boolean;
  onParagraphChange?: (index: number) => void;
}

const PACE_PRESETS = [
  { id: 'intimate', label: 'Slow & Warm', rate: 0.84, pitch: 0.96 },
  { id: 'story', label: 'Storytelling', rate: 0.93, pitch: 1.0 },
  { id: 'natural', label: 'Natural', rate: 1.02, pitch: 1.0 },
];

export function VoiceReadBar({
  paragraphs,
  voiceNoteUrl,
  defaultVoiceName,
  defaultRate = 0.92,
  defaultPitch = 1.0,
  accentColor = '#D6AD62',
  isDark = true,
  onParagraphChange,
}: VoiceReadBarProps) {
  const { setDucking } = useMusic();
  const [voices, setVoices] = useState<RankedVoiceOption[]>([]);
  const [selectedVoice, setSelectedVoice] = useState<string>(defaultVoiceName || '');
  const [paceId, setPaceId] = useState<'intimate' | 'story' | 'natural'>(
    defaultRate <= 0.87 ? 'intimate' : defaultRate >= 0.98 ? 'natural' : 'story'
  );
  const [showVoiceMenu, setShowVoiceMenu] = useState(false);
  const [speechState, setSpeechState] = useState<'idle' | 'speaking' | 'paused'>('idle');
  const [notePlaying, setNotePlaying] = useState(false);
  const noteAudioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    if (!isVoiceSupported()) return;
    const load = () => {
      const ranked = getRankedVoices();
      setVoices(ranked);
      if (!selectedVoice && ranked.length > 0) {
        setSelectedVoice(defaultVoiceName || ranked[0].name);
      }
    };
    load();
    window.speechSynthesis.onvoiceschanged = load;
    return () => {
      voiceReader.stop();
      setDucking(false);
      noteAudioRef.current?.pause();
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const currentPace = PACE_PRESETS.find((p) => p.id === paceId) || PACE_PRESETS[1];

  const handleToggleVoiceNote = () => {
    if (!voiceNoteUrl) return;
    voiceReader.stop();
    if (!noteAudioRef.current) {
      const a = new Audio(voiceNoteUrl);
      a.onended = () => {
        setNotePlaying(false);
        setDucking(false);
      };
      noteAudioRef.current = a;
    }
    if (notePlaying) {
      noteAudioRef.current.pause();
      setNotePlaying(false);
      setDucking(false);
    } else {
      setDucking(true);
      noteAudioRef.current.play().then(() => setNotePlaying(true)).catch(() => {
        setDucking(false);
      });
    }
  };

  const handleToggleReadLetter = () => {
    noteAudioRef.current?.pause();
    setNotePlaying(false);

    if (speechState === 'speaking') {
      voiceReader.pause();
      setDucking(false);
      return;
    }
    if (speechState === 'paused') {
      setDucking(true);
      voiceReader.resume();
      return;
    }

    setDucking(true);
    const ok = voiceReader.speakParagraphs(
      paragraphs,
      {
        voiceName: selectedVoice || undefined,
        rate: currentPace.rate,
        pitch: defaultPitch ?? currentPace.pitch,
      },
      {
        onParagraphChange: (idx) => onParagraphChange?.(idx),
        onStateChange: (st) => {
          setSpeechState(st);
          if (st === 'idle') setDucking(false);
        },
        onEnd: () => {
          setDucking(false);
          onParagraphChange?.(-1);
        },
      }
    );
    if (!ok) setDucking(false);
  };

  const handleStop = () => {
    voiceReader.stop();
    noteAudioRef.current?.pause();
    if (noteAudioRef.current) noteAudioRef.current.currentTime = 0;
    setNotePlaying(false);
    setDucking(false);
    onParagraphChange?.(-1);
  };

  const supported = isVoiceSupported();
  if (!supported && !voiceNoteUrl) return null;

  const isActive = speechState === 'speaking' || notePlaying;
  const surfaceCls = isDark
    ? 'bg-[#080A12]/60 border-[#D6AD62]/30 text-[#F7EBD5]'
    : 'bg-black/[0.04] border-black/15 text-[#2B201A]';

  return (
    <div className={`rounded-2xl border px-4 py-3 backdrop-blur-sm transition-all ${surfaceCls}`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        {/* Primary CTA */}
        <div className="flex flex-wrap items-center gap-2.5">
          {voiceNoteUrl && (
            <button
              type="button"
              onClick={handleToggleVoiceNote}
              className="inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-medium tracking-[0.14em] uppercase transition-all cursor-pointer"
              style={{
                backgroundColor: notePlaying ? accentColor : 'transparent',
                color: notePlaying ? '#080A12' : 'inherit',
                border: `1px solid ${accentColor}`,
              }}
            >
              {notePlaying ? <Pause className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
              <span>{notePlaying ? 'Pause Sender’s Voice' : 'Play Sender’s Voice'}</span>
            </button>
          )}

          {supported && (
            <button
              type="button"
              onClick={handleToggleReadLetter}
              className="inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-medium tracking-[0.16em] uppercase transition-all cursor-pointer"
              style={{
                backgroundColor: accentColor,
                color: isDark ? '#080A12' : '#FFFFFF',
              }}
            >
              {speechState === 'speaking' ? (
                <Pause className="w-3.5 h-3.5" />
              ) : (
                <Play className="w-3.5 h-3.5 ml-0.5" />
              )}
              <span>
                {speechState === 'speaking'
                  ? 'Pause Reading'
                  : speechState === 'paused'
                    ? 'Resume Reading'
                    : 'Read Letter'}
              </span>
            </button>
          )}

          {(speechState !== 'idle' || notePlaying) && (
            <button
              type="button"
              onClick={handleStop}
              aria-label="Stop reading"
              className="inline-flex items-center justify-center w-8 h-8 rounded-full border border-current/25 hover:border-current cursor-pointer"
            >
              <Square className="w-3 h-3" />
            </button>
          )}

          {isActive && (
            <div className="inline-flex items-center gap-2 text-[11px] opacity-80">
              <AudioBars active={isActive} color={accentColor} size="sm" />
              <span className="hidden sm:inline">Reading aloud · music softly lowered</span>
            </div>
          )}
        </div>

        {/* Voice Options toggle */}
        {supported && (
          <button
            type="button"
            onClick={() => setShowVoiceMenu((s) => !s)}
            className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.16em] opacity-75 hover:opacity-100 cursor-pointer"
          >
            <Volume2 className="w-3.5 h-3.5" style={{ color: accentColor }} />
            <span>Voice</span>
            <ChevronDown className={`w-3.5 h-3.5 transition-transform ${showVoiceMenu ? 'rotate-180' : ''}`} />
          </button>
        )}
      </div>

      {/* Expandable Natural Voice & Pace Controls */}
      {showVoiceMenu && supported && (
        <div className="mt-3 pt-3 border-t border-current/12 flex flex-col sm:flex-row gap-3 sm:items-center justify-between text-xs">
          <div className="flex-1 min-w-0">
            <label className="block text-[10px] uppercase tracking-[0.2em] opacity-60 mb-1">
              Narrator Voice (Hindi &amp; English auto-detected)
            </label>
            <select
              value={selectedVoice}
              onChange={(e) => setSelectedVoice(e.target.value)}
              className={`w-full rounded-lg px-3 py-1.5 text-xs border ${
                isDark
                  ? 'bg-[#0D1322] border-[#F7EBD5]/20 text-[#F7EBD5]'
                  : 'bg-white/80 border-black/15 text-[#2B201A]'
              }`}
            >
              {voices.length === 0 && <option value="">Default System Voice</option>}
              {voices.map((v) => (
                <option key={v.name} value={v.name}>
                  {v.isNatural ? '✦ ' : ''}
                  {v.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <p className="text-[10px] uppercase tracking-[0.2em] opacity-60 mb-1">Tone &amp; Pace</p>
            <div className="flex items-center gap-1">
              {PACE_PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setPaceId(p.id as typeof paceId)}
                  className="rounded-full px-2.5 py-1 text-[10px] uppercase tracking-[0.12em] border cursor-pointer transition-colors"
                  style={{
                    borderColor: paceId === p.id ? accentColor : 'rgba(128,128,128,0.28)',
                    backgroundColor: paceId === p.id ? `${accentColor}26` : 'transparent',
                  }}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
