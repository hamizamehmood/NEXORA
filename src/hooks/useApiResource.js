import { useCallback, useEffect, useRef, useState } from 'react';
import { useRefreshTick } from './useRefresh.js';

const INITIAL = { data: null, error: null, loading: true, refreshing: false, updatedAt: null };

/**
 * Runs `fetcher({ force })` on mount, whenever `deps` change and on every
 * refresh-manager tick (automatic 30-minute cycle or manual refresh).
 * Previously loaded data stays visible while a refresh is in flight.
 */
export function useApiResource(fetcher, deps = [], { enabled = true } = {}) {
  const tick = useRefreshTick();
  const [state, setState] = useState(INITIAL);
  const fetcherRef = useRef(fetcher);
  const requestId = useRef(0);
  const mountedTick = useRef(tick);

  useEffect(() => {
    fetcherRef.current = fetcher;
  });

  const run = useCallback(async ({ force = false, reset = false } = {}) => {
    const id = ++requestId.current;
    setState((s) =>
      reset
        ? { ...INITIAL }
        : { ...s, loading: s.data == null, refreshing: s.data != null, error: s.data == null ? null : s.error },
    );
    try {
      const data = await fetcherRef.current({ force });
      if (id !== requestId.current) return;
      setState({ data, error: null, loading: false, refreshing: false, updatedAt: Date.now() });
    } catch (error) {
      if (id !== requestId.current) return;
      console.warn('[NEXORA] data request failed:', error);
      setState((s) => ({ ...s, error, loading: false, refreshing: false }));
    }
  }, []);

  useEffect(() => {
    if (enabled) run({ reset: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, run, ...deps]);

  useEffect(() => {
    if (tick === mountedTick.current) return;
    mountedTick.current = tick;
    if (enabled) run({ force: true });
  }, [tick, enabled, run]);

  const reload = useCallback(() => run({ force: true }), [run]);
  return { ...state, reload };
}
