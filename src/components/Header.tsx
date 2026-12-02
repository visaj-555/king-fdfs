import { Menu } from 'lucide-react';
import { ThemeToggle } from './ThemeToggle';

interface Props {
  title: string;
  subtitle?: string;
  onMenu: () => void;
  actions?: React.ReactNode;
}

export function Header({ title, subtitle, onMenu, actions }: Props) {
  return (
    <header className="topbar">
      <div className="topbar-main">
        <button type="button" className="menu-btn" onClick={onMenu} aria-label="Open menu">
          <Menu size={20} />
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
