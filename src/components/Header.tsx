import { Menu, X } from 'lucide-react';
import { ThemeToggle } from './ThemeToggle';

interface Props {
  title: string;
  subtitle?: string;
  onMenu: () => void;
  menuOpen?: boolean;
  actions?: React.ReactNode;
}

export function Header({ title, subtitle, onMenu, menuOpen = false, actions }: Props) {
  return (
    <header className="topbar">
      <div className="topbar-main">
        <button
          type="button"
          className="menu-btn"
          onClick={onMenu}
          aria-label={menuOpen ? 'Close menu' : 'Open menu'}
          aria-expanded={menuOpen}
          aria-controls="app-sidebar"
        >
          {menuOpen ? <X size={20} aria-hidden /> : <Menu size={20} aria-hidden />}
        </button>
        <div className="topbar-copy">
          <h2 className="page-title">{title}</h2>
          {subtitle ? <p className="page-sub">{subtitle}</p> : null}
        </div>
        <ThemeToggle compact />
      </div>
      {actions ? <div className="actions topbar-actions">{actions}</div> : null}
    </header>
  );
}
