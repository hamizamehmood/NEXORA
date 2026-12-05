import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { readStorage, writeStorage } from '../utils/storage.js';
import { DEFAULT_STATION_ID } from '../services/api/noaaTides.js';

export const DEFAULT_PREFERENCES = {
  theme: 'dark',
  satelliteGroup: 'stations',
  oceanStationId: DEFAULT_STATION_ID,
  nvdWindowDays: 7,
  nvdSampleSize: 400,
  compactTables: false,
};

const STORAGE_KEY = 'preferences';
const PreferencesContext = createContext(null);

function initialPreferences() {
  const stored = readStorage(STORAGE_KEY, {});
  const prefersLight = window.matchMedia?.('(prefers-color-scheme: light)').matches;
  return { ...DEFAULT_PREFERENCES, theme: prefersLight ? 'light' : 'dark', ...stored };
}

export function PreferencesProvider({ children }) {
  const [preferences, setPreferences] = useState(initialPreferences);

  useEffect(() => {
    writeStorage(STORAGE_KEY, preferences);
  }, [preferences]);

  useEffect(() => {
    document.documentElement.dataset.theme = preferences.theme;
    document.querySelector('meta[name="theme-color"]')?.setAttribute(
      'content',
      preferences.theme === 'light' ? '#f4f7fb' : '#070b14',
    );
  }, [preferences.theme]);

  const setPreference = useCallback((key, value) => {
    setPreferences((p) => ({ ...p, [key]: value }));
  }, []);

  const toggleTheme = useCallback(() => {
    setPreferences((p) => ({ ...p, theme: p.theme === 'dark' ? 'light' : 'dark' }));
  }, []);

  const resetPreferences = useCallback(() => {
    setPreferences((p) => ({ ...DEFAULT_PREFERENCES, theme: p.theme }));
  }, []);

  const value = useMemo(
    () => ({ preferences, setPreference, toggleTheme, resetPreferences }),
    [preferences, setPreference, toggleTheme, resetPreferences],
  );

  return <PreferencesContext.Provider value={value}>{children}</PreferencesContext.Provider>;
}

export function usePreferences() {
  const ctx = useContext(PreferencesContext);
  if (!ctx) throw new Error('usePreferences must be used inside <PreferencesProvider>');
  return ctx;
}
