import {
  CalendarCheck,
  LayoutDashboard,
  NotebookPen,
  Settings,
  Sofa,
  Ticket,
} from "lucide-react";
import { NavLink } from "react-router-dom";
import crownAsset from "../assets/Blood-Red Paint Splash Crown.png";
import { ThemeToggle } from "./ThemeToggle";

const links = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard, end: true },
  { to: "/seats", label: "Seat Booking", icon: Sofa },
  { to: "/tickets", label: "Tickets", icon: Ticket },
  { to: "/checklist", label: "Event Checklist", icon: CalendarCheck },
  { to: "/notes", label: "Notes", icon: NotebookPen },
  { to: "/settings", label: "Settings", icon: Settings },
];

interface Props {
  open: boolean;
  onClose: () => void;
}

export function Sidebar({ open, onClose }: Props) {
  return (
    <>
      <div
        className={`sidebar-overlay${open ? " show" : ""}`}
        onClick={onClose}
        aria-hidden={!open}
      />
      <aside
        className={`sidebar${open ? " open" : ""}`}
        aria-label="Main navigation"
      >
        <div className="brand">
          <img
            src={crownAsset}
            alt=""
            className="brand-crown-img"
            aria-hidden
          />
          <h1 className="brand-title">
            K<span>I</span>NG
          </h1>
          <p className="brand-sub">First Day First Show</p>
          <p className="brand-loc">INOX Himalaya Mall · Ahmedabad</p>
        </div>
        <ul className="nav-list">
          {links.map(({ to, label, icon: Icon, end }) => (
            <li key={to}>
              <NavLink
                to={to}
                end={end}
                className={({ isActive }) =>
                  `nav-link${isActive ? " active" : ""}`
                }
                onClick={onClose}
              >
                <Icon size={18} aria-hidden />
                <span>{label}</span>
              </NavLink>
            </li>
          ))}
        </ul>
        <div className="sidebar-theme">
          <ThemeToggle />
        </div>
        <p className="app-footer">
          Admin — MIZAN
          <br />
          © Visaj Panchal
          <br />
          <a href="mailto:visajpanchal777@gmail.com">
            visajpanchal777@gmail.com
          </a>
        </p>
      </aside>
    </>
  );
}
