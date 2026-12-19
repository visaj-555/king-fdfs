import {
  CalendarCheck,
  CalendarDays,
  CreditCard,
  FileDown,
  NotebookPen,
  Sofa,
  Ticket,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import kingTitle from '../assets/king-title.webp';
import poster3 from '../assets/king-3.jpg';
import poster1 from '../assets/poster-1.webp';
import poster2 from '../assets/poster-2.webp';
import { AdminSpotlight } from '../components/AdminSpotlight';
import { StatCard } from '../components/StatCard';
import { useApp } from '../context/AppContext';
import { exportDashboardPdf } from '../utils/export';

const quickLinks = [
  { to: '/seats', label: 'Seat Booking', hint: 'Allocate & manage', icon: Sofa },
  { to: '/tickets', label: 'Tickets', hint: 'Theme ticket PDF', icon: Ticket },
  { to: '/cards', label: 'Cards', hint: 'A4 row print', icon: CreditCard },
  {
    to: '/checklist',
    label: 'Checklist',
    hint: 'Event tasks',
    icon: CalendarCheck,
  },
  { to: '/notes', label: 'Notes', hint: 'Quick notes', icon: NotebookPen },
];

const posters = [
  { src: poster1, alt: 'KING theatrical poster 1', caption: 'Main key art' },
  { src: poster2, alt: 'KING theatrical poster 2', caption: 'Second look' },
  { src: poster3, alt: 'KING theatrical poster 3', caption: 'Fear wears the crown' },
];

export function Dashboard() {
  const { data, seatStats, taskStats } = useApp();
  const recentAlloc = data.allocations.slice(0, 5);
  const recentTasks = [...data.tasks]
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    .slice(0, 5);
  const importantNotes = data.notes.slice(0, 3);

  return (
    <div className="dashboard-page">
      <section className="dashboard-hero dashboard-hero-v2" aria-label="KING FDFS hero">
        <div className="dashboard-hero-media" aria-hidden>
          <img src={poster1} alt="" decoding="async" fetchPriority="high" />
        </div>
        <div className="dashboard-hero-copy">
          <p className="dashboard-hero-kicker">First Day First Show</p>
          <h2 className="dashboard-hero-title">
            <img
              src={kingTitle}
              alt="KING"
              className="dashboard-hero-king-img"
              decoding="async"
              fetchPriority="high"
            />
          </h2>
          <p className="dashboard-hero-meta">
            Command center for INOX Himalaya Mall · Ahmedabad
          </p>
          <p className="dashboard-hero-admin">Admin: Mizan</p>
          <div className="dashboard-hero-actions">
            <div className="dashboard-hero-date">
              <CalendarDays size={14} aria-hidden />
              24 DEC 2026 · Shah Rukh Khan
            </div>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => exportDashboardPdf(seatStats, taskStats)}
            >
              <FileDown size={14} aria-hidden />
              Export PDF
            </button>
          </div>
        </div>
      </section>

      <AdminSpotlight />

      <section className="dashboard-posters" aria-label="KING posters">
        <div className="dashboard-posters-head">
          <div>
            <p className="stat-label">Campaign art</p>
            <h3 className="section-title" style={{ margin: 0 }}>
              Posters
            </h3>
          </div>
          <p className="page-sub" style={{ margin: 0 }}>
            FDFS key visuals for INOX Himalaya Mall
          </p>
        </div>
        <div className="dashboard-poster-grid">
          {posters.map((poster) => (
            <figure key={poster.caption} className="dashboard-poster-frame">
              <img
                src={poster.src}
                alt={poster.alt}
                loading="lazy"
                decoding="async"
              />
              <figcaption>{poster.caption}</figcaption>
            </figure>
          ))}
        </div>
      </section>

      <section className="dashboard-pulse" aria-label="Live statistics">
        <div className="dashboard-pulse-head">
          <div>
            <p className="stat-label">Live pulse</p>
            <h3 className="section-title" style={{ margin: 0 }}>
              Seats & checklist
            </h3>
          </div>
          <div className="dashboard-pulse-meters">
            <div className="dashboard-meter">
              <div className="dashboard-meter-top">
                <span>Occupancy</span>
                <strong>{seatStats.occupancy}%</strong>
              </div>
              <div className="progress">
                <span style={{ width: `${seatStats.occupancy}%` }} />
              </div>
            </div>
            <div className="dashboard-meter">
              <div className="dashboard-meter-top">
                <span>Tasks done</span>
                <strong>{taskStats.completion}%</strong>
              </div>
              <div className="progress">
                <span style={{ width: `${taskStats.completion}%` }} />
              </div>
            </div>
          </div>
        </div>

        <div className="dashboard-stat-grid">
          <StatCard label="Capacity" value={seatStats.total} />
          <StatCard label="Available" value={seatStats.available} />
          <StatCard label="Allocated" value={seatStats.allocated} />
          <StatCard label="Sold" value={seatStats.sold} />
          <StatCard label="Tasks done" value={taskStats.done} />
          <StatCard label="In progress" value={taskStats.inProgress} />
        </div>
      </section>

      <section className="dashboard-launch" aria-label="Quick navigation">
        <p className="stat-label">Launch</p>
        <div className="dashboard-launch-grid">
          {quickLinks.map(({ to, label, hint, icon: Icon }) => (
            <Link key={to} to={to} className="dashboard-launch-tile">
              <span className="dashboard-launch-icon" aria-hidden>
                <Icon size={20} />
              </span>
              <span className="dashboard-launch-copy">
                <strong>{label}</strong>
                <span>{hint}</span>
              </span>
            </Link>
          ))}
        </div>
      </section>

      <section className="dashboard-feed" aria-label="Recent activity">
        <article className="card dashboard-feed-card">
          <div className="dashboard-feed-head">
            <h3 className="section-title" style={{ margin: 0 }}>
              Allocations
            </h3>
            <Link className="dashboard-feed-link" to="/seats">
              Open
            </Link>
          </div>
          {recentAlloc.length === 0 ? (
            <p className="empty">No allocations yet.</p>
          ) : (
            <ul className="dashboard-feed-list">
              {recentAlloc.map((a) => (
                <li key={a.id}>
                  <div>
                    <strong>{a.personName}</strong>
                    <span>
                      {a.seatIds.length} seat{a.seatIds.length === 1 ? '' : 's'}
                    </span>
                  </div>
                  <span
                    className={`badge ${
                      a.paymentStatus === 'Paid'
                        ? 'badge-paid'
                        : a.paymentStatus === 'Pending'
                          ? 'badge-pending'
                          : 'badge-na'
                    }`}
                  >
                    {a.paymentStatus}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </article>

        <article className="card dashboard-feed-card">
          <div className="dashboard-feed-head">
            <h3 className="section-title" style={{ margin: 0 }}>
              Tasks
            </h3>
            <Link className="dashboard-feed-link" to="/checklist">
              Open
            </Link>
          </div>
          {recentTasks.length === 0 ? (
            <p className="empty">No tasks yet.</p>
          ) : (
            <ul className="dashboard-feed-list">
              {recentTasks.map((t) => (
                <li key={t.id}>
                  <div>
                    <strong>{t.name}</strong>
                    <span>{t.assignedTo || 'Unassigned'}</span>
                  </div>
                  <span
                    className={`badge ${
                      t.status === 'Done'
                        ? 'badge-done'
                        : t.status === 'In Progress'
                          ? 'badge-progress'
                          : 'badge-todo'
                    }`}
                  >
                    {t.status}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </article>

        <article className="card dashboard-feed-card">
          <div className="dashboard-feed-head">
            <h3 className="section-title" style={{ margin: 0 }}>
              Notes
            </h3>
            <Link className="dashboard-feed-link" to="/notes">
              Open
            </Link>
          </div>
          {importantNotes.length === 0 ? (
            <p className="empty">No notes yet.</p>
          ) : (
            <ul className="dashboard-feed-list">
              {importantNotes.map((n) => (
                <li key={n.id}>
                  <div>
                    <strong>{n.title}</strong>
                    <span>
                      {n.content.trim().slice(0, 72) || 'No content'}
                      {n.content.trim().length > 72 ? '…' : ''}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </article>
      </section>
    </div>
  );
}
