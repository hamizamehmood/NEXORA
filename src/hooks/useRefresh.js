import { useSyncExternalStore } from 'react';
import { refreshManager } from '../services/refreshManager.js';

export function useRefreshState() {
  return useSyncExternalStore(refreshManager.subscribe, refreshManager.getState);
}

export function useRefreshTick() {
  return useSyncExternalStore(refreshManager.subscribe, () => refreshManager.getState().tick);
}
