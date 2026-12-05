import { useState } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { Bot, Menu } from 'lucide-react';
import Sidebar from '../components/Sidebar.jsx';
import ThemeToggle from '../components/ThemeToggle.jsx';
import RefreshStatus from '../components/RefreshStatus.jsx';
import { usePreferences } from '../hooks/usePreferences.jsx';

const META = {
  '/dashboard': ['Command Overview', 'Live Cyber, Space & Ocean summary in plain English', 'overview'],
  '/dashboard/cyber': ['Cyber Intelligence', 'New software flaws, confirmed real attacks & 30-day risk forecast', 'cyber'],
  '/dashboard/space': ['Space Intelligence', 'Live satellite map, owner countries & orbital altitude', 'space'],
  '/dashboard/ocean': ['Ocean Intelligence', 'US coastal water heights, storm surge & offshore waves', 'ocean'],
  '/dashboard/assistant': ['NEXORA AI Assistant', '8-model AI intelligence analyst & instant live Excel (.xlsx) reports', 'assistant'],
  '/dashboard/monitor': ['API Health Monitor', 'Real-time proof that every feed is live and responding', 'monitor'],
  '/dashboard/settings': ['Settings & Data Guide', 'Refresh schedule, theme, data windows & API catalogue', 'settings'],
};

export default function DashboardLayout() {
  const [navOpen, setNavOpen] = useState(false);
  const { pathname } = useLocation();
  const [title, subtitle, tone] = META[pathname.replace(/\/$/, '')] || ['Dashboard', '', 'overview'];
  const { preferences } = usePreferences();

  return (
    <div
      className={`dash-shell ${preferences.compactTables ? 'compact-tables' : ''}`}
      data-dash-tone={tone}
    >
      <Sidebar open={navOpen} onClose={() => setNavOpen(false)} />
      <div className="dash-main">
        <header className="topbar">
          <button
            type="button"
            className="icon-btn topbar__menu"
            onClick={() => setNavOpen(true)}
            aria-label="Open navigation"
          >
            <Menu size={20} />
          </button>
          <div className="topbar__title">
            <h1>{title}</h1>
            {subtitle && <p>{subtitle}</p>}
          </div>
          <div className="topbar__actions">
            {tone !== 'assistant' && (
              <Link to="/dashboard/assistant" className="btn btn--primary btn--sm topbar__ai">
                <Bot size={15} /> AI Chat
              </Link>
            )}
            <RefreshStatus />
            <ThemeToggle />
          </div>
        </header>
        <main className="dash-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
