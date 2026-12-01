import { Crown, Sun } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

interface Props {
  compact?: boolean;
}

export function ThemeToggle({ compact = false }: Props) {
  const { theme, toggleTheme } = useTheme();
  const isKing = theme === 'king';

  return (
    <button
      type="button"
      className={`theme-toggle${compact ? ' theme-toggle-compact' : ''}`}
      onClick={toggleTheme}
      aria-label={isKing ? 'Switch to light theme' : 'Switch to king theme'}
      title={isKing ? 'Light theme' : 'King theme'}
    >
      <span className={`theme-toggle-track${isKing ? ' king' : ' light'}`}>
        <span className="theme-toggle-thumb" aria-hidden>
          {isKing ? <Crown size={14} strokeWidth={2.4} /> : <Sun size={14} strokeWidth={2.4} />}
        </span>
      </span>
      {!compact ? (
        <span className="theme-toggle-label">{isKing ? 'King' : 'Light'}</span>
      ) : null}
    </button>
  );
}
