import { FileSpreadsheet, Phone, Search, Trash2, Upload } from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import { StatCard } from '../components/StatCard';
import { useToast } from '../components/Toast';
import type { GuestSheetState } from '../types';
import {
  clearGuestSheet,
  loadGuestSheet,
  parseGuestsExcel,
  saveGuestSheet,
} from '../utils/guestExcel';

export function Guests() {
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [sheet, setSheet] = useState<GuestSheetState | null>(() => loadGuestSheet());
  const [search, setSearch] = useState('');
  const [uploading, setUploading] = useState(false);

  const guests = sheet?.guests ?? [];

  const stats = useMemo(() => {
    const totalGuests = guests.length;
    const totalSeats = guests.reduce((sum, g) => sum + g.seats, 0);
    const withNotes = guests.filter((g) => g.notes.length > 0).length;
    return { totalGuests, totalSeats, withNotes };
  }, [guests]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return guests;
    return guests.filter(
      (g) =>
        g.name.toLowerCase().includes(q) ||
        g.phone.toLowerCase().includes(q) ||
        g.notes.toLowerCase().includes(q) ||
        g.timestamp.toLowerCase().includes(q)
    );
  }, [guests, search]);

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    setUploading(true);
    try {
      const parsed = await parseGuestsExcel(file);
      if (parsed.length === 0) {
        toast('No guest rows found in the uploaded sheet');
        return;
      }
      const next: GuestSheetState = {
        fileName: file.name,
        uploadedAt: new Date().toLocaleString('en-IN', {
          day: '2-digit',
          month: 'short',
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
          hour12: true,
        }),
        guests: parsed,
      };
      saveGuestSheet(next);
      setSheet(next);
      toast(`Loaded ${parsed.length} guest registrations`);
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Failed to parse Excel sheet');
    } finally {
      setUploading(false);
    }
  };

  const handleClear = () => {
    clearGuestSheet();
    setSheet(null);
    setSearch('');
    toast('Guest list cleared');
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <div className="seats-stat-grid">
        <StatCard label="Total Guests" value={stats.totalGuests} />
        <StatCard label="Requested Seats" value={stats.totalSeats} />
        <StatCard label="With Notes" value={stats.withNotes} />
      </div>

      <div className="card" style={{ padding: '1.15rem' }}>
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '0.75rem',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
            <FileSpreadsheet size={20} aria-hidden />
            <div>
              <strong style={{ display: 'block', fontSize: '0.95rem' }}>
                {sheet ? sheet.fileName : 'Upload Registration Excel Sheet'}
              </strong>
              <span className="page-sub" style={{ fontSize: '0.8rem' }}>
                {sheet
                  ? `Uploaded ${sheet.uploadedAt} · ${guests.length} entries`
                  : 'Supports .xlsx, .xls, and .csv (Timestamp, Name, Seats, Phone, Additional Notes)'}
              </span>
            </div>
          </div>

          <div className="actions" style={{ display: 'flex', gap: '0.5rem' }}>
            <input
              ref={fileInputRef}
              type="file"
              accept=".xlsx,.xls,.csv"
              onChange={(e) => void handleFileChange(e)}
              style={{ display: 'none' }}
            />
            <button
              type="button"
              className="btn btn-primary btn-sm"
              disabled={uploading}
              onClick={() => fileInputRef.current?.click()}
            >
              <Upload size={15} aria-hidden />
              {uploading ? 'Reading…' : sheet ? 'Upload New Sheet' : 'Upload Excel'}
            </button>
            {sheet ? (
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={handleClear}
              >
                <Trash2 size={15} aria-hidden />
                Clear
              </button>
            ) : null}
          </div>
        </div>

        {guests.length > 0 ? (
          <div style={{ marginTop: '1rem', position: 'relative', maxWidth: '360px' }}>
            <Search
              size={15}
              aria-hidden
              style={{
                position: 'absolute',
                left: '0.75rem',
                top: '50%',
                transform: 'translateY(-50%)',
                opacity: 0.6,
                pointerEvents: 'none',
              }}
            />
            <input
              type="search"
              className="input"
              placeholder="Search name, phone, or notes…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{ paddingLeft: '2.2rem', width: '100%' }}
            />
          </div>
        ) : null}
      </div>

      {guests.length === 0 ? (
        <div className="card" style={{ padding: '2rem', textAlign: 'center' }}>
          <p className="page-sub" style={{ margin: 0 }}>
            No guest sheet uploaded yet. Click <strong>Upload Excel</strong> to import
            registrations.
          </p>
        </div>
      ) : (
        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Timestamp</th>
                  <th>Name</th>
                  <th>No. of Seats</th>
                  <th>Phone Number</th>
                  <th>Additional Notes</th>
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={6} style={{ textAlign: 'center', padding: '1.5rem' }}>
                      No guests match &ldquo;{search}&rdquo;.
                    </td>
                  </tr>
                ) : (
                  filtered.map((guest, idx) => (
                    <tr key={guest.id}>
                      <td>{idx + 1}</td>
                      <td style={{ whiteSpace: 'nowrap' }}>{guest.timestamp || '—'}</td>
                      <td>
                        <strong>{guest.name || '—'}</strong>
                      </td>
                      <td>
                        <span className="badge">{guest.seats}</span>
                      </td>
                      <td style={{ whiteSpace: 'nowrap' }}>
                        {guest.phone ? (
                          <a
                            href={`tel:${guest.phone}`}
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '0.35rem',
                              color: 'inherit',
                              textDecoration: 'none',
                            }}
                          >
                            <Phone size={13} aria-hidden />
                            {guest.phone}
                          </a>
                        ) : (
                          '—'
                        )}
                      </td>
                      <td style={{ maxWidth: '320px' }}>{guest.notes || '—'}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
