import { Link } from 'react-router-dom';
import Logo from './Logo.jsx';
import { SOURCE_LIST } from '../services/api/sources.js';

export default function Footer() {
  return (
    <footer className="footer">
      <div className="container footer__grid">
        <div className="footer__brand">
          <Logo />
          <p>
            Unified cyber, space and ocean intelligence built entirely on live, public, keyless data sources and
            delivered straight to your browser.
          </p>
        </div>
        <div>
          <h4>Platform</h4>
          <Link to="/dashboard">Command Overview</Link>
          <Link to="/dashboard/cyber">Cyber Intelligence</Link>
          <Link to="/dashboard/space">Space Intelligence</Link>
          <Link to="/dashboard/ocean">Ocean Intelligence</Link>
          <Link to="/dashboard/monitor">API Monitor</Link>
        </div>
        <div>
          <h4>Company</h4>
          <Link to="/divisions">Divisions</Link>
          <Link to="/coverage">Coverage</Link>
          <Link to="/sources">Data Sources</Link>
          <Link to="/about">About</Link>
          <Link to="/dashboard/settings">Settings</Link>
        </div>
        <div>
          <h4>Data Providers</h4>
          {SOURCE_LIST.map((s) => (
            <a key={s.id} href={s.docs} target="_blank" rel="noreferrer">
              {s.provider.split(' (')[0]}
            </a>
          ))}
        </div>
      </div>
      <div className="container footer__bottom">
        <span>© {new Date().getFullYear()} NEXORA Intelligence. Data belongs to the respective providers.</span>
        <span className="muted">Not for navigation or operational safety decisions.</span>
      </div>
    </footer>
  );
}
