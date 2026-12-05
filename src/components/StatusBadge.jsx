const LABELS = {
  operational: 'Operational',
  degraded: 'Degraded',
  down: 'Down',
  unknown: 'Not checked',
};

export default function StatusBadge({ status = 'unknown', label }) {
  return (
    <span className={`status-badge status-badge--${status}`}>
      <span className="status-badge__dot" />
      {label || LABELS[status] || status}
    </span>
  );
}

export function SeverityBadge({ severity, score }) {
  const key = (severity || 'UNSCORED').toLowerCase();
  return (
    <span className={`sev-badge sev-badge--${key}`}>
      {score != null && <strong>{Number(score).toFixed(1)}</strong>}
      {severity === 'UNSCORED' ? 'Unscored' : severity?.toLowerCase()}
    </span>
  );
}
