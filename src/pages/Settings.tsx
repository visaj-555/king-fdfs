import { Crown, Sun } from "lucide-react";
import { useRef, useState } from "react";
import poster1 from "../assets/poster-1.webp";
import { AdminSpotlight } from "../components/AdminSpotlight";
import { ConfirmDialog } from "../components/ConfirmDialog";
import { useToast } from "../components/Toast";
import { useApp } from "../context/AppContext";
import { useTheme } from "../context/ThemeContext";
import { TOTAL_CAPACITY } from "../data/seatingConfig";

export function Settings() {
  const { exportJson, importJson, resetData } = useApp();
  const { theme, setTheme } = useTheme();
  const { toast } = useToast();
  const fileRef = useRef<HTMLInputElement>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const downloadJson = () => {
    const blob = new Blob([exportJson()], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `king-fdfs-backup-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast("JSON exported");
  };

  const onImport = async (file: File) => {
    const text = await file.text();
    const res = importJson(text);
    toast(res.ok ? "Data imported" : (res.error ?? "Import failed"));
  };

  return (
    <div className="grid">
      <AdminSpotlight />

      <div className="grid grid-2">
      <div className="card">
        <h3 className="section-title" style={{ marginTop: 0 }}>
          Appearance
        </h3>
        <p style={{ color: "var(--muted)", fontSize: 14 }}>
          Switch between the cinematic King theme and a clean light theme.
          Choice is saved on this device.
        </p>
        <div className="theme-choice-row" role="group" aria-label="Theme">
          <button
            type="button"
            className={`theme-choice${theme === "king" ? " active" : ""}`}
            onClick={() => setTheme("king")}
            aria-pressed={theme === "king"}
          >
            <Crown size={18} aria-hidden />
            <strong>King</strong>
            <span>Red & black cinema look</span>
          </button>
          <button
            type="button"
            className={`theme-choice${theme === "light" ? " active" : ""}`}
            onClick={() => setTheme("light")}
            aria-pressed={theme === "light"}
          >
            <Sun size={18} aria-hidden />
            <strong>Light</strong>
            <span>Bright workspace look</span>
          </button>
        </div>
      </div>

      <div className="card">
        <h3 className="section-title" style={{ marginTop: 0 }}>
          Data management
        </h3>
        <p style={{ color: "var(--muted)", fontSize: 14 }}>
          Seats, bookings, checklist, and notes sync via Supabase for both
          admins. Export is a local snapshot; Import/Reset only touch local
          category preferences.
        </p>
        <div className="actions">
          <button
            type="button"
            className="btn btn-primary"
            onClick={downloadJson}
          >
            Export JSON
          </button>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => fileRef.current?.click()}
          >
            Import JSON
          </button>
          <button
            type="button"
            className="btn btn-danger"
            onClick={() => setConfirmReset(true)}
          >
            Reset data
          </button>
        </div>
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          hidden
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) void onImport(file);
            e.target.value = "";
          }}
        />
      </div>

      <div className="card">
        <h3 className="section-title" style={{ marginTop: 0 }}>
          Application
        </h3>
        <div className="hero-banner" style={{ marginBottom: 16 }}>
          <img src={poster1} alt="KING" loading="lazy" decoding="async" />
          <div className="hero-copy">
            <h2>KING FDFS</h2>
            <p>Management dashboard</p>
          </div>
        </div>
        <ul
          style={{
            margin: 0,
            paddingLeft: "1.1rem",
            color: "var(--muted)",
            lineHeight: 1.7,
          }}
        >
          <li>KING · First Day First Show</li>
          <li>INOX Himalaya Mall · Ahmedabad</li>
          <li>Capacity: {TOTAL_CAPACITY} seats</li>
          <li>Bookings: Supabase (realtime)</li>
          <li>Tasks/Notes: LocalStorage</li>
          <li>Version: 1.0.0</li>
          <li>© Visaj Panchal</li>
          <li>
            <a
              href="mailto:visajpanchal777@gmail.com"
              style={{ color: "var(--crimson-bright)" }}
            >
              visajpanchal777@gmail.com
            </a>
          </li>
        </ul>
      </div>

      <ConfirmDialog
        open={confirmReset}
        title="Reset all data?"
        message="This resets local category preferences only. Shared seats, checklist, and notes in Supabase are unchanged."
        confirmLabel="Reset"
        onCancel={() => setConfirmReset(false)}
        onConfirm={() => {
          resetData();
          setConfirmReset(false);
          toast("Data reset");
        }}
      />
      </div>
    </div>
  );
}
