import { CircleAlert, Inbox, LoaderCircle, RotateCw } from 'lucide-react';

export function Loader({ label = 'Loading live data…', inline = false }) {
  return (
    <div className={inline ? 'loader loader--inline' : 'loader'} role="status">
      <LoaderCircle className="spin" size={inline ? 16 : 22} />
      <span>{label}</span>
    </div>
  );
}

export function Skeleton({ lines = 3 }) {
  return (
    <div className="skeleton" aria-hidden="true">
      {Array.from({ length: lines }, (_, i) => (
        <span key={i} style={{ width: `${90 - i * 12}%` }} />
      ))}
    </div>
  );
}

export function ErrorNotice({ error, onRetry, compact = false }) {
  const message = error?.message || String(error || 'Unknown error');
  return (
    <div className={compact ? 'error-notice error-notice--compact' : 'error-notice'} role="alert">
      <CircleAlert size={compact ? 16 : 20} />
      <div>
        <strong>Live data unavailable</strong>
        <p>{message}</p>
      </div>
      {onRetry && (
        <button type="button" className="btn btn--ghost btn--sm" onClick={onRetry}>
          <RotateCw size={14} /> Retry
        </button>
      )}
    </div>
  );
}

export function EmptyState({ title = 'No records', message }) {
  return (
    <div className="empty-state">
      <Inbox size={22} />
      <strong>{title}</strong>
      {message && <p>{message}</p>}
    </div>
  );
}
