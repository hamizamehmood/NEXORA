import { useMemo, useSyncExternalStore } from 'react';
import { getHealthSnapshot, subscribeHealth, summarizeHealth } from '../services/apiHealth.js';

export function useApiHealth() {
  const snapshot = useSyncExternalStore(subscribeHealth, getHealthSnapshot);
  const summary = useMemo(() => summarizeHealth(snapshot), [snapshot]);
  return { records: snapshot, summary };
}
