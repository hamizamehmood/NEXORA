import { Pause, RefreshCw, Timer } from 'lucide-react';
import { useRefreshState } from '../hooks/useRefresh.js';
import { useNow } from '../hooks/useNow.js';
import { refreshManager } from '../services/refreshManager.js';
import { formatCountdown, formatTime } from '../utils/format.js';

export default function RefreshStatus({ compact = false }) {
  const state = useRefreshState();
  const now = useNow(1000);
  const remaining = state.nextRefreshAt ? state.nextRefreshAt - now : null;

  return (
    <div className="refresh-status">
      <span className="refresh-status__info" title={`Last refresh ${formatTime(state.lastRefreshAt)}`}>
        {state.enabled ? <Timer size={15} /> : <Pause size={15} />}
        {state.enabled ? (
          <>
            {!compact && <span className="muted">Auto-refresh in</span>}
            <span className="mono">{formatCountdown(remaining)}</span>
          </>
        ) : (
          <span className="muted">Auto-refresh paused</span>
        )}
      </span>
      <button
        type="button"
        className="btn btn--ghost btn--sm"
        onClick={() => refreshManager.refreshNow()}
        title="Refresh all live data now"
      >
        <RefreshCw size={14} />
        {!compact && 'Refresh'}
      </button>
    </div>
  );
}
