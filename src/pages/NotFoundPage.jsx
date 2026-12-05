import { Link } from 'react-router-dom';
import { Compass } from 'lucide-react';

export default function NotFoundPage() {
  return (
    <div className="not-found">
      <Compass size={40} />
      <h1>Signal lost</h1>
      <p className="muted">The page you requested does not exist.</p>
      <div className="hero__ctas">
        <Link to="/" className="btn btn--ghost">
          Public website
        </Link>
        <Link to="/dashboard" className="btn btn--primary">
          Dashboard
        </Link>
      </div>
    </div>
  );
}
