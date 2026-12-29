import React, { createContext, useContext, useEffect, useState } from 'react';
import type { ThemeId } from '../types';
import { audioEngine } from '../audio/audioEngine';

interface SettingsContextValue {
  activeTheme: ThemeId;
  setActiveTheme: (theme: ThemeId) => void;
  reducedMotion: boolean;
  setReducedMotion: (val: boolean) => void;
  sfxEnabled: boolean;
  setSfxEnabled: (val: boolean) => void;
  settingsOpen: boolean;
  setSettingsOpen: (open: boolean) => void;
}

const STORAGE_KEY = 'letter2027_settings_v1';

const SettingsContext = createContext<SettingsContextValue | null>(null);

export function SettingsProvider({ children }: { children: React.ReactNode }) {
  const [activeTheme, setActiveTheme] = useState<ThemeId>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}') as { activeTheme?: ThemeId };
      return saved.activeTheme || 'midnight-gold';
    } catch {
      return 'midnight-gold';
    }
  });

  const [reducedMotion, setReducedMotion] = useState<boolean>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}') as { reducedMotion?: boolean };
      if (typeof saved.reducedMotion === 'boolean') return saved.reducedMotion;
    } catch {
      // ignore
    }
    return typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  });

  const [sfxEnabled, setSfxEnabled] = useState<boolean>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}') as { sfxEnabled?: boolean };
      return typeof saved.sfxEnabled === 'boolean' ? saved.sfxEnabled : true;
    } catch {
      return true;
    }
  });

  const [settingsOpen, setSettingsOpen] = useState(false);

  useEffect(() => {
    document.body.setAttribute('data-reduced-motion', reducedMotion ? 'true' : 'false');
    audioEngine.setSfxEnabled(sfxEnabled);
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ activeTheme, reducedMotion, sfxEnabled })
      );
    } catch {
      // ignore
    }
  }, [activeTheme, reducedMotion, sfxEnabled]);

  return (
    <SettingsContext.Provider
      value={{
        activeTheme,
        setActiveTheme,
        reducedMotion,
        setReducedMotion,
        sfxEnabled,
        setSfxEnabled,
        settingsOpen,
        setSettingsOpen,
      }}
    >
      {children}
    </SettingsContext.Provider>
  );
}

export function useSettings(): SettingsContextValue {
  const ctx = useContext(SettingsContext);
  if (!ctx) throw new Error('useSettings must be used inside SettingsProvider');
  return ctx;
}
