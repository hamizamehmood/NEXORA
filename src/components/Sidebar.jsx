import { NavLink } from 'react-router-dom';
import { Activity, Bot, Globe2, LayoutDashboard, Satellite, Settings, ShieldAlert, Waves, X } from 'lucide-react';
import Logo from './Logo.jsx';
import StatusBadge from './StatusBadge.jsx';
import { useApiHealth } from '../hooks/useApiHealth.js';

const NAV = [
  {
    group: 'Command',
    items: [
      { to: '/dashboard', label: 'Overview', icon: LayoutDashboard, end: true },
      { to: '/dashboard/assistant', label: 'AI Chatbox', icon: Bot },
    ],
  },
  {
    group: 'Intelligence Divisions',
    items: [
      { to: '/dashboard/cyber', label: 'Cyber', icon: ShieldAlert, tone: 'cyber' },
      { to: '/dashboard/space', label: 'Space', icon: Satellite, tone: 'space' },
      { to: '/dashboard/ocean', label: 'Ocean', icon: Waves, tone: 'ocean' },
    ],
  },
  {
    group: 'System',
    items: [
      { to: '/dashboard/monitor', label: 'API Monitor', icon: Activity },
      { to: '/dashboard/settings', label: 'Settings', icon: Settings },
      { to: '/', label: 'Public Website', icon: Globe2, end: true },
    ],
  },
];

export default function Sidebar({ open, onClose }) {
  const { summary } = useApiHealth();
  return (
    <>
      <div className={`sidebar-backdrop ${open ? 'show' : ''}`} onClick={onClose} aria-hidden="true" />
      <aside className={`sidebar ${open ? 'open' : ''}`}>
        <div className="sidebar__head">
          <Logo to="/dashboard" />
          <button type="button" className="icon-btn sidebar__close" onClick={onClose} aria-label="Close navigation">
            <X size={18} />
          </button>
        </div>
        <nav className="sidebar__nav" aria-label="Dashboard">
          {NAV.map((section) => (
            <div key={section.group} className="sidebar__group">
              <span className="sidebar__label">{section.group}</span>
              {section.items.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  onClick={onClose}
                  className={({ isActive }) => `sidebar__link ${item.tone ? `tone-${item.tone}` : ''} ${isActive ? 'active' : ''}`}
                >
                  <item.icon size={18} />
                  <span>{item.label}</span>
                </NavLink>
              ))}
            </div>
          ))}
        </nav>
        <NavLink to="/dashboard/monitor" className="sidebar__health" onClick={onClose}>
          <span className="muted">Data feeds</span>
          <StatusBadge
            status={summary.overall}
            label={
              summary.overall === 'unknown'
                ? 'Connecting…'
                : `${summary.operational}/${summary.checked} healthy · ${summary.total - summary.checked} idle`
            }
          />
        </NavLink>
      </aside>
    </>
  );
}
