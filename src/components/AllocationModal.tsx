import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import type {
  Allocation,
  CelebrationPackage,
  GuestRegistration,
  PaymentStatus,
  SeatStatus,
} from '../types';
import { PACKAGE_OPTIONS } from '../utils/packages';

export interface AllocationFormValues {
  personName: string;
  contact: string;
  seatIds: string[];
  allocationDate: string;
  paymentStatus: PaymentStatus;
  celebrationPackage: CelebrationPackage;
  notes: string;
  status: SeatStatus;
}

interface Props {
  open: boolean;
  title: string;
  seatIds: string[];
  initial?: Allocation | null;
  initialStatus?: SeatStatus;
  onClose: () => void;
  onSubmit: (values: AllocationFormValues) => void;
  onChangeSeats?: () => void;
  extraActions?: React.ReactNode;
  guests?: GuestRegistration[];
}

const empty = (): AllocationFormValues => ({
  personName: '',
  contact: '',
  seatIds: [],
  allocationDate: new Date().toISOString().slice(0, 10),
  paymentStatus: 'Pending',
  celebrationPackage: '',
  notes: '',
  status: 'allocated',
});

export function AllocationModal({
  open,
  title,
  seatIds,
  initial,
  initialStatus,
  onClose,
  onSubmit,
  onChangeSeats,
  extraActions,
  guests = [],
}: Props) {
  const [form, setForm] = useState<AllocationFormValues>(empty());
  const [guestId, setGuestId] = useState('');
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) setGuestId('');
  }

  const pickGuest = (id: string) => {
    setGuestId(id);
    const guest = guests.find((g) => g.id === id);
    setForm((f) =>
      guest
        ? { ...f, personName: guest.name, contact: guest.phone, notes: guest.notes }
        : { ...f, personName: '', contact: '', notes: '' }
    );
  };

  useEffect(() => {
    if (!open) return;
    if (initial) {
      setForm({
        personName: initial.personName,
        contact: initial.contact ?? '',
        seatIds: initial.seatIds,
        allocationDate: initial.allocationDate,
        paymentStatus: initial.paymentStatus,
        celebrationPackage: initial.celebrationPackage ?? '',
        notes: initial.notes ?? '',
        status: initialStatus ?? 'allocated',
      });
    } else {
      setForm({ ...empty(), seatIds });
    }
  }, [open, initial, seatIds, initialStatus]);

  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  const seats = (initial ? form.seatIds : seatIds).join(', ');

  return createPortal(
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="alloc-modal-title">
      <div className="modal modal-sheet">
        <div className="modal-sheet-handle" aria-hidden />
        <div className="modal-header">
          <h3 id="alloc-modal-title">{title}</h3>
          <button type="button" className="btn btn-ghost btn-sm" onClick={onClose} aria-label="Close">
            ×
          </button>
        </div>
        <form
          className="modal-form"
          onSubmit={(e) => {
            e.preventDefault();
            onSubmit({ ...form, seatIds: initial ? form.seatIds : seatIds });
          }}
        >
          <div className="modal-body grid">
            {!initial && guests.length > 0 ? (
              <div className="field">
                <label htmlFor="guestPick">Guest</label>
                <select id="guestPick" value={guestId} onChange={(e) => pickGuest(e.target.value)}>
                  <option value="">Other (custom)</option>
                  {guests.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.name} · {g.seats} seat{g.seats === 1 ? '' : 's'}
                      {g.phone ? ` · ${g.phone}` : ''}
                    </option>
                  ))}
                </select>
              </div>
            ) : null}
            <div className="field">
              <label htmlFor="personName">Person / Group Name *</label>
              <input
                id="personName"
                required
                value={form.personName}
                onChange={(e) => setForm((f) => ({ ...f, personName: e.target.value }))}
                autoComplete="name"
              />
            </div>
            <div className="field">
              <label htmlFor="contact">Contact Number</label>
              <input
                id="contact"
                value={form.contact}
                onChange={(e) => setForm((f) => ({ ...f, contact: e.target.value }))}
                inputMode="tel"
                autoComplete="tel"
              />
            </div>
            <div className="grid grid-2">
              <div className="field">
                <label>Selected Seats</label>
                <input value={seats} readOnly />
              </div>
              <div className="field">
                <label>Total Seats</label>
                <input value={String((initial ? form.seatIds : seatIds).length)} readOnly />
              </div>
            </div>
            {initial && onChangeSeats ? (
              <button type="button" className="btn btn-ghost" onClick={onChangeSeats}>
                Change seats on chart
              </button>
            ) : null}
            <div className="grid grid-2">
              <div className="field">
                <label htmlFor="allocationDate">Allocation Date</label>
                <input
                  id="allocationDate"
                  type="date"
                  value={form.allocationDate}
                  onChange={(e) => setForm((f) => ({ ...f, allocationDate: e.target.value }))}
                />
              </div>
              <div className="field">
                <label htmlFor="paymentStatus">Payment Status</label>
                <select
                  id="paymentStatus"
                  value={form.paymentStatus}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, paymentStatus: e.target.value as PaymentStatus }))
                  }
                >
                  <option>Pending</option>
                  <option>Paid</option>
                  <option>Not Applicable</option>
                </select>
              </div>
            </div>
            {initial ? (
              <div className="field">
                <label htmlFor="seatStatus">Seat Status</label>
                <select
                  id="seatStatus"
                  value={form.status}
                  onChange={(e) => setForm((f) => ({ ...f, status: e.target.value as SeatStatus }))}
                >
                  <option value="allocated">Allocated</option>
                  <option value="sold">Sold</option>
                </select>
              </div>
            ) : null}
            <fieldset className="option-group">
              <legend>Celebration Package</legend>
              <label
                className={`option-card${form.celebrationPackage === '' ? ' selected' : ''}`}
                htmlFor="package-none"
              >
                <input
                  id="package-none"
                  type="radio"
                  name="celebrationPackage"
                  checked={form.celebrationPackage === ''}
                  onChange={() => setForm((f) => ({ ...f, celebrationPackage: '' }))}
                />
                <span className="option-card-copy">
                  <strong>None</strong>
                  <span>Ticket only</span>
                </span>
              </label>
              {PACKAGE_OPTIONS.map((option) => (
                <label
                  key={option.value}
                  className={`option-card${form.celebrationPackage === option.value ? ' selected' : ''}`}
                  htmlFor={`package-${option.value}`}
                >
                  <input
                    id={`package-${option.value}`}
                    type="radio"
                    name="celebrationPackage"
                    checked={form.celebrationPackage === option.value}
                    onChange={() =>
                      setForm((f) => ({ ...f, celebrationPackage: option.value }))
                    }
                  />
                  <span className="option-card-copy">
                    <strong>{option.shortLabel}</strong>
                    <span>{option.description}</span>
                  </span>
                </label>
              ))}
            </fieldset>
            <div className="field">
              <label htmlFor="notes">Notes</label>
              <textarea
                id="notes"
                value={form.notes}
                onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
              />
            </div>
          </div>
          <div className="modal-footer">
            <div className="actions modal-footer-extra">{extraActions}</div>
            <div className="actions modal-footer-primary">
              <button type="button" className="btn btn-ghost" onClick={onClose}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary">
                {initial ? 'Save' : 'Allocate'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>,
    document.body,
  );
}
