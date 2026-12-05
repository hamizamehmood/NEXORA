import { Link } from 'react-router-dom';

export default function Logo({ to = '/', compact = false }) {
  return (
    <Link to={to} className="logo" aria-label="NEXORA Intelligence home">
      <img src="/favicon.svg" alt="" width="32" height="32" />
      {!compact && (
        <span className="logo__text">
          NEXORA<span className="logo__sub">Intelligence</span>
        </span>
      )}
    </Link>
  );
}
