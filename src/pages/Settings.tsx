import { useRef, useState } from 'react';
import poster1 from '../assets/poster-1.jpg';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { useToast } from '../components/Toast';
import { useApp } from '../context/AppContext';
import { TOTAL_CAPACITY } from '../data/seatingConfig';

export function Settings() {
  const { exportJson, importJson, resetData } = useApp();
  const { toast } = useToast();
  const fileRef = useRef<HTMLInputElement>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const downloadJson = () => {
    const blob = new Blob([exportJson()], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `king-fdfs-backup-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast('JSON exported');
  };

  const onImport = async (file: File) => {
    const text = await file.text();
    const res = importJson(text);
    toast(res.ok ? 'Data imported' : res.error ?? 'Import failed');
  };

  return (
    <div className="grid grid-2">
      <div className="card">
        <h3 style={{ marginTop: 0, color: 'var(--gold-light)' }}>Data management</h3>
        <p style={{ color: 'var(--muted)', fontSize: 14 }}>
          LocalStorage only — data stays on this browser and does not sync across devices.
        </p>
        <div className="actions">
          <button type="button" className="btn btn-primary" onClick={downloadJson}>
            Export JSON
          </button>
          <button type="button" className="btn btn-ghost" onClick={() => fileRef.current?.click()}>
            Import JSON
          </button>
          <button type="button" className="btn btn-danger" onClick={() => setConfirmReset(true)}>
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
            e.target.value = '';
          }}
        />
      </div>

      <div className="card">
        <h3 style={{ marginTop: 0, color: 'var(--gold-light)' }}>Application</h3>
        <div className="hero-banner" style={{ marginBottom: 16 }}>
          <img src={poster1} alt="KING" />
          <div className="hero-copy">
            <h2>KING FDFS</h2>
            <p>Management dashboard</p>
          </div>
        </div>
        <ul style={{ margin: 0, paddingLeft: '1.1rem', color: 'var(--muted)', lineHeight: 1.7 }}>
          <li>KING · First Day First Show</li>
          <li>INOX Himalaya Mall · Ahmedabad</li>
          <li>Capacity: {TOTAL_CAPACITY} seats</li>
          <li>Storage: LocalStorage (versioned)</li>
          <li>Version: 1.0.0</li>
          <li>© Visaj Panchal</li>
          <li>
            <a href="mailto:visajpanchal777@gmail.com" style={{ color: 'var(--gold-light)' }}>
              visajpanchal777@gmail.com
            </a>
          </li>
        </ul>
      </div>

      <ConfirmDialog
        open={confirmReset}
        title="Reset all data?"
        message="This clears allocations, tasks, notes, and seat statuses. Export a backup first if needed."
        confirmLabel="Reset"
        onCancel={() => setConfirmReset(false)}
        onConfirm={() => {
          resetData();
          setConfirmReset(false);
          toast('Data reset');
        }}
      />
    </div>
  );
}
