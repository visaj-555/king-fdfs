import { useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Header } from './Header';
import { Sidebar } from './Sidebar';

const titles: Record<string, { title: string; subtitle: string }> = {
  '/': { title: 'Command Center', subtitle: 'KING FDFS · live overview' },
  '/seats': { title: 'Seat Booking', subtitle: 'INOX Himalaya Mall allocation' },
  '/tickets': {
    title: 'Ticket Generator',
    subtitle: 'King theme · PNG & PDF download',
  },
  '/checklist': { title: 'Event Checklist', subtitle: 'FDFS task management' },
  '/notes': { title: 'Notes', subtitle: 'General event notes' },
  '/settings': { title: 'Settings', subtitle: 'Data & application' },
};

export function Layout() {
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  const meta = titles[pathname] ?? titles['/'];

  return (
    <div className="app-shell">
      <Sidebar open={open} onClose={() => setOpen(false)} />
      <div className="main">
        <Header title={meta.title} subtitle={meta.subtitle} onMenu={() => setOpen(true)} />
        <Outlet />
      </div>
    </div>
  );
}
