import { useState } from 'react';
import { createPortal } from 'react-dom';
import type { GuestInput } from '../hooks/useGuests';
import type { GuestRegistration } from '../types';

interface Props {
  initial?: GuestRegistration | null;
  onClose: () => void;
  onSubmit: (values: GuestInput) => void;
}

const empty = (): GuestInput => ({ timestamp: '', name: '', seats: 1, phone: '', notes: '' });

export function GuestModal({ initial, onClose, onSubmit }: Props) {
  const [form, setForm] = useState<GuestInput>(() => (initial ? { ...initial } : empty()));

  const set = <K extends keyof GuestInput>(key: K, value: GuestInput[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  return createPortal(
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="guest-modal-title">
      <div className="modal modal-sheet">
        <div className="modal-sheet-handle" aria-hidden />
        <div className="modal-header">
          <h3 id="guest-modal-title">{initial ? 'Edit Guest' : 'Add Guest'}</h3>
          <button type="button" className="btn btn-ghost btn-sm" onClick={onClose} aria-label="Close">
            ×
          </button>
        </div>
        <form
          className="modal-form"
          onSubmit={(e) => {
            e.preventDefault();
            onSubmit({ ...form, name: form.name.trim(), phone: form.phone.trim(), notes: form.notes.trim() });
          }}
        >
          <div className="modal-body grid">
            <div className="field">
              <label htmlFor="guestName">Name *</label>
              <input id="guestName" required value={form.name} onChange={(e) => set('name', e.target.value)} />
            </div>
            <div className="grid grid-2">
              <div className="field">
                <label htmlFor="guestSeats">No. of Seats</label>
                <input
                  id="guestSeats"
                  type="number"
                  min={1}
                  value={form.seats}
                  onChange={(e) => set('seats', Math.max(1, Number(e.target.value) || 1))}
                />
              </div>
              <div className="field">
                <label htmlFor="guestPhone">Phone Number</label>
                <input
                  id="guestPhone"
                  inputMode="tel"
                  value={form.phone}
                  onChange={(e) => set('phone', e.target.value)}
                />
              </div>
            </div>
            <div className="field">
              <label htmlFor="guestNotes">Additional Notes</label>
              <textarea id="guestNotes" value={form.notes} onChange={(e) => set('notes', e.target.value)} />
            </div>
          </div>
          <div className="modal-footer">
            <div className="actions modal-footer-primary">
              <button type="button" className="btn btn-ghost" onClick={onClose}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary">
                {initial ? 'Save' : 'Add'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>,
    document.body,
  );
}
