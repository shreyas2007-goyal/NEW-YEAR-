import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { MusicTrack, SceneAudioMap, SceneAudioSlotId } from '../types';
import {
  ALL_DEFAULT_TRACKS,
  DEFAULT_SCENE_AUDIO,
} from '../data/musicCatalog';
import { audioEngine } from './audioEngine';
import {
  deleteUserAudioFromDb,
  loadAllUserAudioFromDb,
  saveUserAudioToDb,
} from '../lib/audioStorage';

interface MusicContextValue {
  tracks: MusicTrack[];
  currentTrack: MusicTrack | null;
  isPlaying: boolean;
  volume: number;
  isMuted: boolean;
  isDucked: boolean;
  currentTime: number;
  duration: number;
  favourites: string[];
  sceneAudio: SceneAudioMap;
  autoplayBlocked: boolean;
  musicEnabled: boolean;
  countdownOffsetSec: number;
  setCountdownOffsetSec: (sec: number) => void;
  selectAndPlay: (
    trackId: string,
    opts?: { force?: boolean; unmute?: boolean; startOffsetSec?: number }
  ) => Promise<boolean>;
  playCustomUrl: (url: string, title?: string) => Promise<boolean>;
  togglePlay: () => Promise<void>;
  nextTrack: () => void;
  prevTrack: () => void;
  seek: (ratio: number) => void;
  setVolume: (vol: number) => void;
  setDucking: (ducked: boolean) => void;
  setMuted: (muted: boolean) => void;
  toggleMute: () => void;
  setMusicEnabled: (enabled: boolean) => void;
  toggleFavourite: (trackId: string) => void;
  assignSceneTrack: (slot: SceneAudioSlotId, trackId: string) => void;
  playSceneSlot: (
    slot: SceneAudioSlotId,
    opts?: { force?: boolean; unmute?: boolean }
  ) => Promise<boolean>;
  addUserAudioFiles: (files: FileList | File[]) => Promise<MusicTrack[]>;
  removeUserTrack: (trackId: string) => void;
  clearAutoplayNotice: () => void;
}

const SESSION_KEY = 'letter2027_music_prefs_v4';

interface SavedMusicPrefs {
  volume: number;
  isMuted: boolean;
  favourites: string[];
  sceneAudio: SceneAudioMap;
  musicEnabled: boolean;
  countdownOffsetSec: number;
}

function loadPrefs(): Partial<SavedMusicPrefs> {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY) || localStorage.getItem(SESSION_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as Partial<SavedMusicPrefs>;
  } catch {
    return {};
  }
}

const MusicContext = createContext<MusicContextValue | null>(null);

export function MusicProvider({ children }: { children: React.ReactNode }) {
  const initialPrefs = useMemo(() => loadPrefs(), []);
  const [userTracks, setUserTracks] = useState<MusicTrack[]>([]);
  const [customVirtualTrack, setCustomVirtualTrack] = useState<MusicTrack | null>(null);
  const [currentTrackId, setCurrentTrackId] = useState<string>(ALL_DEFAULT_TRACKS[0].id);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isDucked, setIsDucked] = useState(false);
  const [volume, setVolumeState] = useState(
    typeof initialPrefs.volume === 'number' ? initialPrefs.volume : 0.72
  );
  const [isMuted, setIsMuted] = useState(Boolean(initialPrefs.isMuted));
  const [musicEnabled, setMusicEnabledState] = useState(
    initialPrefs.musicEnabled !== undefined ? initialPrefs.musicEnabled : true
  );
  const [countdownOffsetSec, setCountdownOffsetSec] = useState<number>(
    typeof initialPrefs.countdownOffsetSec === 'number' ? initialPrefs.countdownOffsetSec : 0
  );
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(ALL_DEFAULT_TRACKS[0].durationSec);
  const [favourites, setFavourites] = useState<string[]>(
    Array.isArray(initialPrefs.favourites) ? initialPrefs.favourites : []
  );
  const [sceneAudio, setSceneAudio] = useState<SceneAudioMap>({
    ...DEFAULT_SCENE_AUDIO,
    ...(initialPrefs.sceneAudio || {}),
  });
  const [autoplayBlocked, setAutoplayBlocked] = useState(false);
  const createdUrlsRef = useRef<string[]>([]);

  const tracks = useMemo(
    () => [...userTracks, ...ALL_DEFAULT_TRACKS],
    [userTracks]
  );

  const currentTrack = useMemo(() => {
    if (customVirtualTrack && currentTrackId === customVirtualTrack.id) {
      return customVirtualTrack;
    }
    return tracks.find((t) => t.id === currentTrackId) || ALL_DEFAULT_TRACKS[0];
  }, [tracks, currentTrackId, customVirtualTrack]);

  // Restore user-uploaded Bollywood / Hollywood songs from IndexedDB on mount
  useEffect(() => {
    let active = true;
    loadAllUserAudioFromDb().then((stored) => {
      if (!active || stored.length === 0) return;
      const hydrated: MusicTrack[] = stored.map((entry) => {
        const url = URL.createObjectURL(entry.blob);
        createdUrlsRef.current.push(url);
        return {
          id: entry.id,
          title: entry.title,
          artist: entry.artist,
          category: 'personal',
          durationSec: 180,
          mood: 'Saved personal audio (persisted on this device)',
          playbackSource: 'audio',
          audioUrl: url,
          artworkColor: '#2E1826',
          artworkAccent: '#D6AD62',
          isUserUpload: true,
        };
      });
      setUserTracks(hydrated);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    audioEngine.setCallbacks(
      (curr, dur) => {
        setCurrentTime(curr);
        setDuration(dur);
      },
      () => {
        setIsPlaying(false);
      }
    );
    audioEngine.setVolume(volume);
    audioEngine.setMuted(isMuted);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const urls = createdUrlsRef.current;
    return () => {
      for (const u of urls) {
        URL.revokeObjectURL(u);
      }
    };
  }, []);

  useEffect(() => {
    const prefs: SavedMusicPrefs = {
      volume,
      isMuted,
      favourites,
      sceneAudio,
      musicEnabled,
      countdownOffsetSec,
    };
    try {
      sessionStorage.setItem(SESSION_KEY, JSON.stringify(prefs));
      localStorage.setItem(SESSION_KEY, JSON.stringify(prefs));
    } catch {
      // ignore
    }
  }, [volume, isMuted, favourites, sceneAudio, musicEnabled, countdownOffsetSec]);

  const selectAndPlay = useCallback(
    async (
      trackId: string,
      opts?: { force?: boolean; unmute?: boolean; startOffsetSec?: number }
    ): Promise<boolean> => {
      const target = tracks.find((t) => t.id === trackId);
      if (!target) return false;
      setCustomVirtualTrack(null);
      setCurrentTrackId(target.id);
      setDuration(target.durationSec || 180);
      setCurrentTime(opts?.startOffsetSec || 0);

      if (!musicEnabled && !opts?.force) return false;
      if (opts?.force && !musicEnabled) setMusicEnabledState(true);
      if (opts?.unmute && isMuted) {
        setIsMuted(false);
        audioEngine.setMuted(false);
      }

      const ok = await audioEngine.playTrack(target, opts?.startOffsetSec || 0);
      setIsPlaying(ok);
      setAutoplayBlocked(!ok);
      return ok;
    },
    [tracks, musicEnabled, isMuted]
  );

  const playCustomUrl = useCallback(async (url: string, title = 'Sender’s Selected Song'): Promise<boolean> => {
    const vt: MusicTrack = {
      id: `custom-letter-${url.slice(-12)}`,
      title,
      artist: 'Attached to this letter',
      category: 'personal',
      durationSec: 180,
      mood: 'Personal soundtrack',
      playbackSource: 'audio',
      audioUrl: url,
      artworkColor: '#311722',
      artworkAccent: '#D6AD62',
      isUserUpload: true,
    };
    setCustomVirtualTrack(vt);
    setCurrentTrackId(vt.id);
    setMusicEnabledState(true);
    const ok = await audioEngine.playDirectUrl(url);
    setIsPlaying(ok);
    setAutoplayBlocked(!ok);
    return ok;
  }, []);

  const togglePlay = useCallback(async () => {
    audioEngine.unlock();
    if (isPlaying) {
      audioEngine.pause();
      setIsPlaying(false);
      return;
    }
    if (!musicEnabled) setMusicEnabledState(true);
    if (customVirtualTrack && currentTrackId === customVirtualTrack.id && customVirtualTrack.audioUrl) {
      const ok = await audioEngine.playDirectUrl(customVirtualTrack.audioUrl);
      setIsPlaying(ok);
      setAutoplayBlocked(!ok);
      return;
    }
    const ok = await audioEngine.playTrack(currentTrack);
    setCurrentTrackId(currentTrack.id);
    setIsPlaying(ok);
    setAutoplayBlocked(!ok);
  }, [isPlaying, currentTrack, musicEnabled, customVirtualTrack, currentTrackId]);

  const nextTrack = useCallback(() => {
    if (tracks.length === 0) return;
    const idx = tracks.findIndex((t) => t.id === currentTrackId);
    const next = tracks[(idx + 1) % tracks.length];
    void selectAndPlay(next.id, { force: true });
  }, [tracks, currentTrackId, selectAndPlay]);

  const prevTrack = useCallback(() => {
    if (tracks.length === 0) return;
    const idx = tracks.findIndex((t) => t.id === currentTrackId);
    const prev = tracks[(idx - 1 + tracks.length) % tracks.length];
    void selectAndPlay(prev.id, { force: true });
  }, [tracks, currentTrackId, selectAndPlay]);

  const seek = useCallback((ratio: number) => {
    audioEngine.seek(ratio);
  }, []);

  const setVolume = useCallback(
    (vol: number) => {
      const clamped = Math.max(0, Math.min(1, vol));
      setVolumeState(clamped);
      audioEngine.setVolume(clamped);
      if (clamped > 0 && isMuted) {
        setIsMuted(false);
        audioEngine.setMuted(false);
      }
    },
    [isMuted]
  );

  const setDucking = useCallback((ducked: boolean) => {
    setIsDucked(ducked);
    audioEngine.setDucking(ducked);
  }, []);

  const setMuted = useCallback((muted: boolean) => {
    setIsMuted(muted);
    audioEngine.setMuted(muted);
  }, []);

  const toggleMute = useCallback(() => {
    setIsMuted((prev) => {
      const next = !prev;
      audioEngine.setMuted(next);
      return next;
    });
  }, []);

  const setMusicEnabled = useCallback((enabled: boolean) => {
    setMusicEnabledState(enabled);
    if (!enabled) {
      audioEngine.pause();
      setIsPlaying(false);
    }
  }, []);

  const toggleFavourite = useCallback((trackId: string) => {
    setFavourites((prev) =>
      prev.includes(trackId) ? prev.filter((id) => id !== trackId) : [...prev, trackId]
    );
  }, []);

  const assignSceneTrack = useCallback((slot: SceneAudioSlotId, trackId: string) => {
    setSceneAudio((prev) => ({ ...prev, [slot]: trackId }));
  }, []);

  const playSceneSlot = useCallback(
    async (
      slot: SceneAudioSlotId,
      opts?: { force?: boolean; unmute?: boolean }
    ): Promise<boolean> => {
      if (!musicEnabled && !opts?.force) return false;
      const trackId = sceneAudio[slot] || DEFAULT_SCENE_AUDIO[slot];
      const offset = slot === 'countdown' ? countdownOffsetSec : 0;
      return await selectAndPlay(trackId, {
        force: opts?.force,
        unmute: opts?.unmute,
        startOffsetSec: offset,
      });
    },
    [musicEnabled, sceneAudio, countdownOffsetSec, selectAndPlay]
  );

  const addUserAudioFiles = useCallback(async (files: FileList | File[]): Promise<MusicTrack[]> => {
    const added: MusicTrack[] = [];
    for (const file of Array.from(files)) {
      if (!file.type.startsWith('audio/') && !/\.(mp3|m4a|wav|ogg|aac|flac)$/i.test(file.name)) {
        continue;
      }
      if (file.size > 35 * 1024 * 1024) continue;
      const id = `user-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const cleanTitle = file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim() || 'Personal Track';
      const url = URL.createObjectURL(file);
      createdUrlsRef.current.push(url);

      await saveUserAudioToDb({
        id,
        title: cleanTitle,
        artist: 'Your Uploaded Song',
        mimeType: file.type || 'audio/mpeg',
        blob: file,
        createdAt: Date.now(),
      });

      added.push({
        id,
        title: cleanTitle,
        artist: 'Your Uploaded Song',
        category: 'personal',
        durationSec: 180,
        mood: 'Saved on this device · Plays directly inside the site',
        playbackSource: 'audio',
        audioUrl: url,
        artworkColor: '#2E1826',
        artworkAccent: '#D6AD62',
        isUserUpload: true,
      });
    }
    if (added.length > 0) {
      setUserTracks((prev) => [...added, ...prev]);
    }
    return added;
  }, []);

  const removeUserTrack = useCallback(
    (trackId: string) => {
      void deleteUserAudioFromDb(trackId);
      setUserTracks((prev) => {
        const target = prev.find((t) => t.id === trackId);
        if (target?.audioUrl) URL.revokeObjectURL(target.audioUrl);
        return prev.filter((t) => t.id !== trackId);
      });
      if (currentTrackId === trackId) {
        audioEngine.stop();
        setIsPlaying(false);
        setCurrentTrackId(ALL_DEFAULT_TRACKS[0].id);
      }
    },
    [currentTrackId]
  );

  return (
    <MusicContext.Provider
      value={{
        tracks,
        currentTrack,
        isPlaying,
        volume,
        isMuted,
        isDucked,
        currentTime,
        duration,
        favourites,
        sceneAudio,
        autoplayBlocked,
        musicEnabled,
        countdownOffsetSec,
        setCountdownOffsetSec,
        selectAndPlay,
        playCustomUrl,
        togglePlay,
        nextTrack,
        prevTrack,
        seek,
        setVolume,
        setDucking,
        setMuted,
        toggleMute,
        setMusicEnabled,
        toggleFavourite,
        assignSceneTrack,
        playSceneSlot,
        addUserAudioFiles,
        removeUserTrack,
        clearAutoplayNotice: () => setAutoplayBlocked(false),
      }}
    >
      {children}
    </MusicContext.Provider>
  );
}

export function useMusic(): MusicContextValue {
  const ctx = useContext(MusicContext);
  if (!ctx) throw new Error('useMusic must be used inside MusicProvider');
  return ctx;
}
