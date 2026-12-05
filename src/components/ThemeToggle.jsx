import { Moon, Sun } from 'lucide-react';
import { usePreferences } from '../hooks/usePreferences.jsx';

export default function ThemeToggle() {
  const { preferences, toggleTheme } = usePreferences();
  const dark = preferences.theme === 'dark';
  return (
    <button
      type="button"
      className="icon-btn"
      onClick={toggleTheme}
      aria-label={dark ? 'Switch to light theme' : 'Switch to dark theme'}
      title={dark ? 'Light theme' : 'Dark theme'}
    >
      {dark ? <Sun size={18} /> : <Moon size={18} />}
    </button>
  );
}
