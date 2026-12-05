import { NavLink, useLocation } from 'react-router-dom';
import { Globe2, ShieldAlert, Satellite, Waves } from 'lucide-react';

const TABS = [
  { to: '/cyber', label: 'Cyber', tone: 'cyber', icon: ShieldAlert },
  { to: '/space', label: 'Space', tone: 'space', icon: Satellite },
  { to: '/ocean', label: 'Ocean', tone: 'ocean', icon: Waves },
  { to: '/coverage', label: 'Coverage', tone: 'coverage', icon: Globe2 },
];

export default function DivisionTabNav() {
  const { pathname } = useLocation();
  const show = pathname === '/' || TABS.some((t) => pathname.startsWith(t.to));

  if (!show) return null;

  return (
    <nav className="division-tabs" aria-label="Intelligence areas">
      <div className="container division-tabs__inner">
        {TABS.map((tab) => (
          <NavLink
            key={tab.to}
            to={tab.to}
            className={({ isActive }) => `division-tabs__tab division-tabs__tab--${tab.tone} ${isActive ? 'active' : ''}`}
          >
            <tab.icon size={16} />
            {tab.label}
          </NavLink>
        ))}
      </div>
    </nav>
  );
}