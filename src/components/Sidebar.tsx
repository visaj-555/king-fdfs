import {
  CalendarCheck,
  CreditCard,
  LayoutDashboard,
  LogOut,
  NotebookPen,
  Settings,
  Sofa,
  Ticket,
  Users,
} from "lucide-react";
import { NavLink } from "react-router-dom";
import crownAsset from "../assets/crown.webp";
import kingTitle from "../assets/king-title.webp";
import { useAuth } from "../context/AuthContext";
import { ThemeToggle } from "./ThemeToggle";

const links = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard, end: true },
  { to: "/seats", label: "Seat Booking", icon: Sofa },
  { to: "/guests", label: "Guests", icon: Users },
  { to: "/tickets", label: "Tickets", icon: Ticket },
  { to: "/cards", label: "Cards", icon: CreditCard },
  { to: "/checklist", label: "Event Checklist", icon: CalendarCheck },
  { to: "/notes", label: "Notes", icon: NotebookPen },
  { to: "/settings", label: "Settings", icon: Settings },
];

interface Props {
  open: boolean;
  onClose: () => void;
}

export function Sidebar({ open, onClose }: Props) {
  const { user, signOut } = useAuth();

  return (
    <>
      <div
        className={`sidebar-overlay${open ? " show" : ""}`}
        onClick={onClose}
        aria-hidden={!open}
      />
      <aside
        id="app-sidebar"
        className={`sidebar${open ? " open" : ""}`}
        aria-label="Main navigation"
      >
        <div className="brand">
          <img
            src={crownAsset}
            alt=""
            className="brand-crown-img"
            width={52}
            height={52}
            decoding="async"
            aria-hidden
          />
          <img
            src={kingTitle}
            alt="KING"
            className="brand-king-img"
            decoding="async"
          />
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
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            style={{ width: "100%", marginTop: "0.5rem" }}
            onClick={() => {
              onClose();
              void signOut();
            }}
          >
            <LogOut size={16} aria-hidden />
            Sign out
          </button>
        </div>
        <p className="app-footer">
          Admin — {user?.email ?? "MIZAN"}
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
