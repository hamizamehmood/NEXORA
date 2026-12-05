import { readStorage, writeStorage } from '../utils/storage.js';

const STORAGE_KEY = 'refresh';
const SCHEMA = 2;
export const DEFAULT_REFRESH_SETTINGS = {
  intervalMinutes: 2,
  enabled: true,
  pauseWhenHidden: false,
};
export const REFRESH_INTERVAL_OPTIONS = [2, 5, 10, 15, 30, 60];

const listeners = new Set();
let timer = null;
let pendingWhileHidden = false;

const stored = readStorage(STORAGE_KEY, {});
const resetInterval = stored.v !== SCHEMA;
let state = {
  ...DEFAULT_REFRESH_SETTINGS,
  ...stored,
  intervalMinutes: resetInterval ? DEFAULT_REFRESH_SETTINGS.intervalMinutes : stored.intervalMinutes,
  v: SCHEMA,
  tick: 0,
  lastRefreshAt: Date.now(),
  lastReason: 'initial',
  nextRefreshAt: null,
};

function emit() {
  for (const fn of listeners) fn();
}

function setState(patch) {
  state = { ...state, ...patch };
  emit();
}

function persist() {
  const { intervalMinutes, enabled, pauseWhenHidden } = state;
  writeStorage(STORAGE_KEY, { intervalMinutes, enabled, pauseWhenHidden, v: SCHEMA });
}

if (resetInterval) persist();

function schedule() {
  clearTimeout(timer);
  if (!state.enabled) {
    setState({ nextRefreshAt: null });
    return;
  }
  const next = state.lastRefreshAt + state.intervalMinutes * 60000;
  setState({ nextRefreshAt: next });
  timer = setTimeout(() => fire('scheduled'), Math.max(0, next - Date.now()));
}

function fire(reason) {
  if (reason === 'scheduled' && state.pauseWhenHidden && document.hidden) {
    pendingWhileHidden = true;
    return;
  }
  pendingWhileHidden = false;
  setState({ tick: state.tick + 1, lastRefreshAt: Date.now(), lastReason: reason });
  schedule();
}

if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) return;
    const overdue = state.enabled && state.nextRefreshAt && Date.now() >= state.nextRefreshAt;
    if (pendingWhileHidden || overdue) fire('scheduled-resume');
  });
}

schedule();

/**
 * Global refresh scheduler. Every subscribed data hook re-fetches when `tick`
 * increments, which happens automatically every `intervalMinutes` (2 by
 * default) or on demand through `refreshNow()`.
 */
export const refreshManager = {
  getState: () => state,
  subscribe(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  },
  refreshNow() {
    fire('manual');
  },
  updateSettings(patch) {
    setState(patch);
    persist();
    schedule();
  },
  resetSettings() {
    setState({ ...DEFAULT_REFRESH_SETTINGS });
    persist();
    schedule();
  },
};
