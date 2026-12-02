import { CalendarDays, FileDown } from "lucide-react";
import { Link } from "react-router-dom";
import kingTitle from "../assets/king-title.webp";
import poster1 from "../assets/poster-1.webp";
import poster2 from "../assets/poster-2.webp";
import { StatCard } from "../components/StatCard";
import { useApp } from "../context/AppContext";
import { exportDashboardPdf } from "../utils/export";

export function Dashboard() {
  const { data, seatStats, taskStats } = useApp();
  const recentAlloc = data.allocations.slice(0, 5);
  const recentTasks = [...data.tasks]
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    .slice(0, 5);
  const importantNotes = data.notes.slice(0, 3);

  return (
    <div className="grid" style={{ gap: "1.25rem" }}>
      <section className="dashboard-hero" aria-label="KING FDFS hero">
        <div className="dashboard-hero-media" aria-hidden>
          <img
            src={poster1}
            alt=""
            decoding="async"
            fetchPriority="high"
          />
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
            Live seat & event command center for INOX Himalaya Mall, Ahmedabad.
          </p>
          <div className="dashboard-hero-date">
            <CalendarDays size={14} aria-hidden />
            24 DEC 2026 · Shah Rukh Khan
          </div>
        </div>
      </section>

      <div className="grid grid-2">
        <div className="hero-banner">
          <img
            src={poster1}
            alt="KING movie poster"
            loading="lazy"
            decoding="async"
          />
          <div className="hero-copy">
            <h2>KING</h2>
            <p>First Day First Show · INOX Himalaya Mall</p>
          </div>
        </div>
        <div className="hero-banner">
          <img
            src={poster2}
            alt="KING action poster"
            loading="lazy"
            decoding="async"
          />
          <div className="hero-copy">
            <h2>24 DEC 2026</h2>
            <p>Shah Rukh Khan · Siddharth Anand</p>
          </div>
        </div>
      </div>

      <div className="toolbar" style={{ justifyContent: "space-between" }}>
        <h3 className="section-title">Live Statistics</h3>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => exportDashboardPdf(seatStats, taskStats)}
        >
          <FileDown size={16} /> Export Dashboard PDF
        </button>
      </div>

      <div>
        <p className="stat-label" style={{ marginBottom: 8 }}>
          Seats
        </p>
        <div className="grid grid-5" style={{ display: "grid", gap: "1rem" }}>
          <StatCard label="Total" value={seatStats.total} />
          <StatCard label="Available" value={seatStats.available} />
          <StatCard label="Allocated" value={seatStats.allocated} />
          <StatCard label="Sold" value={seatStats.sold} />
          <StatCard label="Occupancy" value={`${seatStats.occupancy}%`} />
        </div>
        <div className="card" style={{ marginTop: "1rem" }}>
          <div className="stat-label">Seat occupancy</div>
          <div className="progress">
            <span style={{ width: `${seatStats.occupancy}%` }} />
          </div>
        </div>
      </div>

      <div>
        <p className="stat-label" style={{ marginBottom: 8 }}>
          Checklist
        </p>
        <div className="grid grid-5" style={{ display: "grid", gap: "1rem" }}>
          <StatCard label="Total Tasks" value={taskStats.total} />
          <StatCard label="Todo" value={taskStats.todo} />
          <StatCard label="In Progress" value={taskStats.inProgress} />
          <StatCard label="Done" value={taskStats.done} />
          <StatCard label="Completion" value={`${taskStats.completion}%`} />
        </div>
        <div className="card" style={{ marginTop: "1rem" }}>
          <div className="stat-label">Task completion</div>
          <div className="progress">
            <span style={{ width: `${taskStats.completion}%` }} />
          </div>
        </div>
      </div>

      <div className="grid grid-3">
        <div className="card">
          <h3 className="section-title" style={{ marginTop: 0 }}>
            Recent allocations
          </h3>
          {recentAlloc.length === 0 ? (
            <p className="empty">No allocations yet.</p>
          ) : (
            <ul style={{ margin: 0, paddingLeft: "1.1rem" }}>
              {recentAlloc.map((a) => (
                <li key={a.id} style={{ marginBottom: 8 }}>
                  <strong>{a.personName}</strong> · {a.seatIds.length} seats ·{" "}
                  {a.paymentStatus}
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="card">
          <h3 className="section-title" style={{ marginTop: 0 }}>
            Recently updated tasks
          </h3>
          {recentTasks.length === 0 ? (
            <p className="empty">No tasks yet.</p>
          ) : (
            <ul style={{ margin: 0, paddingLeft: "1.1rem" }}>
              {recentTasks.map((t) => (
                <li key={t.id} style={{ marginBottom: 8 }}>
                  <strong>{t.name}</strong> · {t.status}
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="card">
          <h3 className="section-title" style={{ marginTop: 0 }}>
            Important notes
          </h3>
          {importantNotes.length === 0 ? (
            <p className="empty">No notes yet.</p>
          ) : (
            <ul style={{ margin: 0, paddingLeft: "1.1rem" }}>
              {importantNotes.map((n) => (
                <li key={n.id} style={{ marginBottom: 8 }}>
                  <strong>{n.title}</strong>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <div className="card quick-nav-card">
        <h3 className="section-title" style={{ marginTop: 0 }}>
          Quick navigation
        </h3>
        <div className="actions">
          <Link className="btn btn-primary" to="/seats">
            Seat Booking
          </Link>
          <Link className="btn btn-ghost" to="/checklist">
            Checklist
          </Link>
          <Link className="btn btn-ghost" to="/notes">
            Notes
          </Link>
          <Link className="btn btn-ghost" to="/settings">
            Settings
          </Link>
        </div>
      </div>
    </div>
  );
}
