import { useEffect, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Header } from './Header';
import { Sidebar } from './Sidebar';

const titles: Record<string, { title: string; subtitle: string }> = {
  '/': { title: 'Command Center', subtitle: 'KING FDFS · live overview' },
  '/seats': { title: 'Seat Booking', subtitle: 'INOX Himalaya Mall allocation' },
  '/guests': { title: 'Guests', subtitle: 'Registration sheet · Excel import' },
  '/tickets': {
    title: 'Ticket Generator',
    subtitle: 'King theme · PNG & PDF download',
  },
  '/cards': {
    title: 'Card Generator',
    subtitle: 'A4 print · Mastercard size front & back',
  },
  '/checklist': { title: 'Event Checklist', subtitle: 'FDFS task management' },
  '/notes': { title: 'Notes', subtitle: 'General event notes' },
  '/settings': { title: 'Settings', subtitle: 'Data & application' },
};

const MOBILE_NAV_MQ = '(max-width: 1023px)';

export function Layout() {
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  const meta = titles[pathname] ?? titles['/'];

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!open) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    document.documentElement.classList.add('nav-open');

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };

    const onResize = () => {
      if (!window.matchMedia(MOBILE_NAV_MQ).matches) setOpen(false);
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('resize', onResize);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.documentElement.classList.remove('nav-open');
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('resize', onResize);
    };
  }, [open]);

  return (
    <div className="app-shell">
      <Sidebar open={open} onClose={() => setOpen(false)} />
      <div className="main">
        <Header
          title={meta.title}
          subtitle={meta.subtitle}
          onMenu={() => setOpen((current) => !current)}
          menuOpen={open}
        />
        <div className="page-content">
          <Outlet />
        </div>
      </div>
    </div>
  );
}
