import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Maximize2 } from 'lucide-react';
import LiveDot from './LiveDot.jsx';
import DetailModal from './DetailModal.jsx';

export default function StatCard({ label, value, sub, explain, icon: Icon, tone = 'cyan', loading = false, to, live = true }) {
  const [open, setOpen] = useState(false);
  const note = explain || sub;
  const body = (
    <>
      <div className="stat-card__top">
        <span className="stat-card__label">{label}</span>
        <span className="stat-card__tools">
          {live && <LiveDot label="" />}
          {!to && (
            <button
              type="button"
              className="icon-btn icon-btn--tiny"
              onClick={() => setOpen(true)}
              aria-label={`Show a larger view of ${label}`}
              title="Larger view"
            >
              <Maximize2 size={13} />
            </button>
          )}
          {Icon && (
            <span className="stat-card__icon">
              <Icon size={16} />
            </span>
          )}
        </span>
      </div>
      <div className="stat-card__value">{loading ? <span className="shimmer" /> : value}</div>
      {sub && <div className="stat-card__sub">{sub}</div>}
    </>
  );
  const className = `stat-card stat-card--${tone}${to ? ' stat-card--link' : ''}`;
  return (
    <>
      {to ? (
        <Link to={to} className={className}>
          {body}
        </Link>
      ) : (
        <div className={className}>{body}</div>
      )}
      {open && (
        <DetailModal title={label} explain={note} live={live} onClose={() => setOpen(false)}>
          <p className="detail-modal__figure">{loading ? 'Loading…' : value}</p>
          {sub && <p className="muted">{sub}</p>}
        </DetailModal>
      )}
    </>
  );
}
