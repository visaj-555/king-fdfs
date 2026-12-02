import { useEffect, useState } from 'react';
import type { Allocation, PaymentStatus, SeatStatus } from '../types';

export interface AllocationFormValues {
  personName: string;
  contact: string;
  seatIds: string[];
  allocationDate: string;
  paymentStatus: PaymentStatus;
  beverages: boolean;
  merchandise: boolean;
  screenNumber: string;
  showTime: string;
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
  extraActions?: React.ReactNode;
}

const empty = (): AllocationFormValues => ({
  personName: '',
  contact: '',
  seatIds: [],
  allocationDate: new Date().toISOString().slice(0, 10),
  paymentStatus: 'Pending',
  beverages: false,
  merchandise: false,
  screenNumber: '',
  showTime: '',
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
  extraActions,
}: Props) {
  const [form, setForm] = useState<AllocationFormValues>(empty());

  useEffect(() => {
    if (!open) return;
    if (initial) {
      setForm({
        personName: initial.personName,
        contact: initial.contact ?? '',
        seatIds: initial.seatIds,
        allocationDate: initial.allocationDate,
        paymentStatus: initial.paymentStatus,
        beverages: Boolean(initial.beverages),
        merchandise: Boolean(initial.merchandise),
        screenNumber: initial.screenNumber ?? '',
        showTime: initial.showTime ?? '',
        notes: initial.notes ?? '',
        status: initialStatus ?? 'allocated',
      });
    } else {
      setForm({ ...empty(), seatIds });
    }
  }, [open, initial, seatIds, initialStatus]);

  if (!open) return null;

  const seats = (initial ? form.seatIds : seatIds).join(', ');

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true">
      <div className="modal">
        <div className="modal-header">
          <h3>{title}</h3>
          <button type="button" className="btn btn-ghost btn-sm" onClick={onClose} aria-label="Close">
            ×
          </button>
        </div>
        <form
          className="grid"
          onSubmit={(e) => {
            e.preventDefault();
            onSubmit({ ...form, seatIds: initial ? form.seatIds : seatIds });
          }}
        >
          <div className="field">
            <label htmlFor="personName">Person / Group Name *</label>
            <input
              id="personName"
              required
              value={form.personName}
              onChange={(e) => setForm((f) => ({ ...f, personName: e.target.value }))}
            />
          </div>
          <div className="field">
            <label htmlFor="contact">Contact Number</label>
            <input
              id="contact"
              value={form.contact}
              onChange={(e) => setForm((f) => ({ ...f, contact: e.target.value }))}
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
          <div className="grid grid-2">
            <div className="field">
              <label htmlFor="screenNumber">Screen Number</label>
              <input
                id="screenNumber"
                value={form.screenNumber}
                onChange={(e) => setForm((f) => ({ ...f, screenNumber: e.target.value }))}
                placeholder="e.g. Audi 3"
              />
            </div>
            <div className="field">
              <label htmlFor="showTime">Show Time</label>
              <input
                id="showTime"
                value={form.showTime}
                onChange={(e) => setForm((f) => ({ ...f, showTime: e.target.value }))}
                placeholder="e.g. 10:00 AM"
              />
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
          <fieldset className="check-group">
            <legend>Add-ons</legend>
            <label className="check-row" htmlFor="beverages">
              <input
                id="beverages"
                type="checkbox"
                checked={form.beverages}
                onChange={(e) => setForm((f) => ({ ...f, beverages: e.target.checked }))}
              />
              <span>🥤 Beverages</span>
            </label>
            <label className="check-row" htmlFor="merchandise">
              <input
                id="merchandise"
                type="checkbox"
                checked={form.merchandise}
                onChange={(e) => setForm((f) => ({ ...f, merchandise: e.target.checked }))}
              />
              <span>🧢 Merchandise</span>
            </label>
          </fieldset>
          <div className="field">
            <label htmlFor="notes">Notes</label>
            <textarea
              id="notes"
              value={form.notes}
              onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
            />
          </div>
          <div className="actions" style={{ justifyContent: 'space-between' }}>
            <div className="actions">{extraActions}</div>
            <div className="actions">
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
    </div>
  );
}
