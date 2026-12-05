import { Link } from 'react-router-dom';

export default function StatCard({ label, value, sub, icon: Icon, tone = 'cyan', loading = false, to }) {
  const body = (
    <>
      <div className="stat-card__top">
        <span className="stat-card__label">{label}</span>
        {Icon && (
          <span className="stat-card__icon">
            <Icon size={16} />
          </span>
        )}
      </div>
      <div className="stat-card__value">{loading ? <span className="shimmer" /> : value}</div>
      {sub && <div className="stat-card__sub">{sub}</div>}
    </>
  );
  const className = `stat-card stat-card--${tone}${to ? ' stat-card--link' : ''}`;
  return to ? (
    <Link to={to} className={className}>
      {body}
    </Link>
  ) : (
    <div className={className}>{body}</div>
  );
}
