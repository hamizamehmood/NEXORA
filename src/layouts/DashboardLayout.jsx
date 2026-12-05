import { useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Menu } from 'lucide-react';
import Sidebar from '../components/Sidebar.jsx';
import ThemeToggle from '../components/ThemeToggle.jsx';
import RefreshStatus from '../components/RefreshStatus.jsx';
import { usePreferences } from '../hooks/usePreferences.jsx';

const TITLES = {
  '/dashboard': ['Command Overview', 'Cross-division situational awareness'],
  '/dashboard/cyber': ['Cyber Intelligence', 'Vulnerabilities, active exploitation and exploit prediction'],
  '/dashboard/space': ['Space Intelligence', 'Orbital catalogue analytics and live tracking'],
  '/dashboard/ocean': ['Ocean Intelligence', 'Coastal water levels, tides and marine conditions'],
  '/dashboard/monitor': ['API Monitor', 'Live health of every upstream data provider'],
  '/dashboard/settings': ['Settings', 'Theme, refresh cycle and dashboard configuration'],
};

export default function DashboardLayout() {
  const [navOpen, setNavOpen] = useState(false);
  const { pathname } = useLocation();
  const [title, subtitle] = TITLES[pathname.replace(/\/$/, '')] || ['Dashboard', ''];
  const { preferences } = usePreferences();

  return (
    <div className={`dash-shell ${preferences.compactTables ? 'compact-tables' : ''}`}>
      <Sidebar open={navOpen} onClose={() => setNavOpen(false)} />
      <div className="dash-main">
        <header className="topbar">
          <button type="button" className="icon-btn topbar__menu" onClick={() => setNavOpen(true)} aria-label="Open navigation">
            <Menu size={20} />
          </button>
          <div className="topbar__title">
            <h1>{title}</h1>
            {subtitle && <p>{subtitle}</p>}
          </div>
          <div className="topbar__actions">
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
