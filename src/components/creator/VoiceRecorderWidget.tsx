import { useEffect, useRef, useState } from 'react';
import { Mic, Square, Trash2, Play, Pause, Volume2 } from 'lucide-react';
import { getRankedVoices, isVoiceSupported, voiceReader, type RankedVoiceOption } from '../../audio/voiceReader';
import { AudioBars } from '../ui/AudioBars';

interface VoiceRecorderWidgetProps {
  paragraphs: string[];
  voicePreset?: { voiceName?: string; rate?: number; pitch?: number };
  voiceNoteLocalUrl?: string;
  onVoicePresetChange: (preset: { voiceName?: string; rate?: number; pitch?: number }) => void;
  onVoiceNoteReady: (blob: Blob, previewUrl: string) => Promise<void>;
  onVoiceNoteRemove: () => void;
}

export function VoiceRecorderWidget({
  paragraphs,
  voicePreset,
  voiceNoteLocalUrl,
  onVoicePresetChange,
  onVoiceNoteReady,
  onVoiceNoteRemove,
}: VoiceRecorderWidgetProps) {
  const [voices, setVoices] = useState<RankedVoiceOption[]>([]);
  const [recording, setRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [recError, setRecError] = useState<string | null>(null);
  const [previewingNote, setPreviewingNote] = useState(false);
  const [readingPreview, setReadingPreview] = useState(false);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);
  const noteAudioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    if (!isVoiceSupported()) return;
    const load = () => setVoices(getRankedVoices());
    load();
    window.speechSynthesis.onvoiceschanged = load;
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
      voiceReader.stop();
      noteAudioRef.current?.pause();
    };
  }, []);

  const startRecording = async () => {
    setRecError(null);
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setRecError('Voice recording is unavailable in this browser.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const preferredMime = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
        ? 'audio/webm;codecs=opus'
        : MediaRecorder.isTypeSupported('audio/mp4')
          ? 'audio/mp4'
          : '';
      const recorder = preferredMime
        ? new MediaRecorder(stream, { mimeType: preferredMime })
        : new MediaRecorder(stream);

      chunksRef.current = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };
      recorder.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || 'audio/webm' });
        const previewUrl = URL.createObjectURL(blob);
        void onVoiceNoteReady(blob, previewUrl);
      };

      recorderRef.current = recorder;
      recorder.start();
      setRecording(true);
      setSeconds(0);
      timerRef.current = window.setInterval(() => {
        setSeconds((s) => {
          if (s >= 180) {
            stopRecording();
            return 180;
          }
          return s + 1;
        });
      }, 1000);
    } catch {
      setRecError('Microphone permission was denied. You can still use the built-in narrator voice.');
    }
  };

  const stopRecording = () => {
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      recorderRef.current.stop();
    }
    setRecording(false);
  };

  const handleReadPreview = () => {
    if (readingPreview) {
      voiceReader.stop();
      setReadingPreview(false);
      return;
    }
    const clean = paragraphs.map((p) => p.trim()).filter(Boolean);
    if (clean.length === 0) return;
    setReadingPreview(true);
    voiceReader.speakParagraphs(
      clean,
      {
        voiceName: voicePreset?.voiceName || voices[0]?.name,
        rate: voicePreset?.rate ?? 0.9,
        pitch: voicePreset?.pitch ?? 1.0,
      },
      {
        onStateChange: (st) => {
          if (st === 'idle') setReadingPreview(false);
        },
      }
    );
  };

  const toggleNotePreview = () => {
    if (!voiceNoteLocalUrl) return;
    if (!noteAudioRef.current || noteAudioRef.current.src !== voiceNoteLocalUrl) {
      const a = new Audio(voiceNoteLocalUrl);
      a.onended = () => setPreviewingNote(false);
      noteAudioRef.current = a;
    }
    if (previewingNote) {
      noteAudioRef.current.pause();
      setPreviewingNote(false);
    } else {
      noteAudioRef.current.play().then(() => setPreviewingNote(true)).catch(() => {});
    }
  };

  return (
    <div className="velvet-surface rounded-2xl p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-[10px] uppercase tracking-[0.26em] text-[#D6AD62]">
            Voice &amp; Narration
          </p>
          <p className="font-editorial text-xl text-[#F7EBD5]">
            Add a warm voice to read your letter aloud
          </p>
        </div>

        <button
          type="button"
          onClick={handleReadPreview}
          disabled={!paragraphs.some((p) => p.trim())}
          className="inline-flex items-center gap-2 rounded-full px-4 py-2 text-[11px] uppercase tracking-[0.16em] bg-[#D6AD62]/15 border border-[#D6AD62]/50 text-[#F7EBD5] hover:bg-[#D6AD62] hover:text-[#080A12] transition-colors cursor-pointer disabled:opacity-40"
        >
          {readingPreview ? <Pause className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
          <span>{readingPreview ? 'Stop Preview' : 'Read Letter Preview'}</span>
        </button>
      </div>

      {/* Narrator Voice Picker */}
      {isVoiceSupported() && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-[10px] uppercase tracking-[0.2em] text-[#F7EBD5]/55 mb-1">
              Preferred Narrator Voice
            </label>
            <select
              value={voicePreset?.voiceName || voices[0]?.name || ''}
              onChange={(e) =>
                onVoicePresetChange({ ...voicePreset, voiceName: e.target.value })
              }
              className="w-full rounded-xl px-3 py-2 bg-[#080A12]/80 border border-[#F7EBD5]/15 text-xs text-[#F7EBD5]"
            >
              {voices.length === 0 && <option value="">Default Voice</option>}
              {voices.map((v) => (
                <option key={v.name} value={v.name}>
                  {v.isNatural ? '✦ ' : ''}
                  {v.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[10px] uppercase tracking-[0.2em] text-[#F7EBD5]/55 mb-1">
              Speaking Pace ({(voicePreset?.rate ?? 0.92).toFixed(2)}×)
            </label>
            <input
              type="range"
              min={0.78}
              max={1.12}
              step={0.02}
              value={voicePreset?.rate ?? 0.92}
              onChange={(e) =>
                onVoicePresetChange({ ...voicePreset, rate: Number(e.target.value) })
              }
              className="w-full mt-2 accent-[#D6AD62]"
            />
          </div>
        </div>
      )}

      {/* Optional Real Voice Note Recording */}
      <div className="pt-3 border-t border-[#F7EBD5]/10 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          {!recording ? (
            <button
              type="button"
              onClick={() => void startRecording()}
              className="inline-flex items-center gap-2 rounded-full px-4 py-2 text-[11px] uppercase tracking-[0.16em] border border-[#D9A4AC]/55 text-[#F7EBD5] hover:bg-[#542B3D]/50 transition-colors cursor-pointer"
            >
              <Mic className="w-3.5 h-3.5 text-[#D9A4AC]" />
              <span>{voiceNoteLocalUrl ? 'Re-record My Voice' : 'Record My Own Voice'}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={stopRecording}
              className="inline-flex items-center gap-2 rounded-full px-4 py-2 text-[11px] uppercase tracking-[0.16em] bg-[#B43F52] text-white cursor-pointer"
            >
              <Square className="w-3 h-3 fill-current" />
              <span>Stop ({Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, '0')})</span>
            </button>
          )}

          {recording && <AudioBars active color="#D9A4AC" size="sm" />}

          {voiceNoteLocalUrl && !recording && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={toggleNotePreview}
                className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] border border-[#D6AD62]/45 text-[#D6AD62] cursor-pointer"
              >
                {previewingNote ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                <span>{previewingNote ? 'Pause' : 'Play Note'}</span>
              </button>
              <button
                type="button"
                onClick={onVoiceNoteRemove}
                aria-label="Remove recorded voice note"
                className="p-1.5 text-[#F7EBD5]/55 hover:text-[#D9A4AC] cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>
        <span className="text-[11px] text-[#F7EBD5]/48">
          Optional · Max 3 min · Private
        </span>
      </div>

      {recError && <p className="text-xs text-[#D9A4AC]">{recError}</p>}
    </div>
  );
}
