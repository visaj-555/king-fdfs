import { useMemo, useState } from 'react';
import type { Allocation } from '../types';
import { formatAllocationSeats } from '../utils/export';
import { packageLabel } from '../utils/packages';
import { SEAT_MAP } from '../data/seatingConfig';

interface Props {
  allocations: Allocation[];
  onEdit: (a: Allocation) => void;
  onSold: (id: string) => void;
  onRelease: (id: string) => void;
  onDelete: (id: string) => void;
}

type SortKey = 'personName' | 'allocationDate' | 'paymentStatus' | 'total';

function paymentBadgeClass(status: Allocation['paymentStatus']) {
  if (status === 'Paid') return 'badge-paid';
  if (status === 'Pending') return 'badge-pending';
  return 'badge-na';
}

export function AllocationTable({ allocations, onEdit, onSold, onRelease, onDelete }: Props) {
  const [q, setQ] = useState('');
  const [payment, setPayment] = useState('all');
  const [sort, setSort] = useState<SortKey>('allocationDate');
  const [asc, setAsc] = useState(false);

  const rows = useMemo(() => {
    let list = [...allocations];
    if (q.trim()) {
      const s = q.toLowerCase();
      list = list.filter(
        (a) =>
          a.personName.toLowerCase().includes(s) ||
          (a.contact ?? '').includes(s) ||
          a.seatIds.some((id) => id.toLowerCase().includes(s)) ||
          (a.notes ?? '').toLowerCase().includes(s)
      );
    }
    if (payment !== 'all') list = list.filter((a) => a.paymentStatus === payment);
    list.sort((a, b) => {
      let av: string | number = '';
      let bv: string | number = '';
      if (sort === 'total') {
        av = a.seatIds.length;
        bv = b.seatIds.length;
      } else {
        av = a[sort] ?? '';
        bv = b[sort] ?? '';
      }
      if (av < bv) return asc ? -1 : 1;
      if (av > bv) return asc ? 1 : -1;
      return 0;
    });
    return list;
  }, [allocations, q, payment, sort, asc]);

  const rowsLabel = (a: Allocation) =>
    [...new Set(a.seatIds.map((id) => SEAT_MAP[id]?.row).filter(Boolean))].join(', ');

  const filters = (
    <div className="toolbar filter-bar">
      <div className="field filter-grow">
        <label htmlFor="alloc-search">Search</label>
        <input
          id="alloc-search"
          placeholder="Name, contact, seat…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          inputMode="search"
          autoComplete="off"
        />
      </div>
      <div className="field">
        <label htmlFor="alloc-pay">Payment</label>
        <select id="alloc-pay" value={payment} onChange={(e) => setPayment(e.target.value)}>
          <option value="all">All</option>
          <option>Pending</option>
          <option>Paid</option>
          <option>Not Applicable</option>
        </select>
      </div>
      <div className="field">
        <label htmlFor="alloc-sort">Sort</label>
        <select
          id="alloc-sort"
          value={sort}
          onChange={(e) => setSort(e.target.value as SortKey)}
        >
          <option value="allocationDate">Date</option>
          <option value="personName">Name</option>
          <option value="paymentStatus">Payment</option>
          <option value="total">Total seats</option>
        </select>
      </div>
      <button type="button" className="btn btn-ghost btn-sm" onClick={() => setAsc((v) => !v)}>
        {asc ? 'Asc' : 'Desc'}
      </button>
    </div>
  );

  if (rows.length === 0) {
    return (
      <div>
        {filters}
        <p className="empty">No allocations found.</p>
      </div>
    );
  }

  return (
    <div>
      {filters}

      <div className="data-cards mobile-only" aria-label="Allocations">
        {rows.map((a) => (
          <article key={a.id} className="data-card">
            <div className="data-card-head">
              <div className="data-card-title">
                <h4>{a.personName}</h4>
                {a.contact ? <p className="data-card-sub">{a.contact}</p> : null}
              </div>
              <span className={`badge ${paymentBadgeClass(a.paymentStatus)}`}>
                {a.paymentStatus}
              </span>
            </div>
            <dl className="data-card-meta">
              <div>
                <dt>Seats</dt>
                <dd>
                  {formatAllocationSeats(a)} · {a.seatIds.length}
                </dd>
              </div>
              <div>
                <dt>Row</dt>
                <dd>{rowsLabel(a) || '—'}</dd>
              </div>
              <div>
                <dt>Package</dt>
                <dd>{packageLabel(a.celebrationPackage ?? '')}</dd>
              </div>
              <div>
                <dt>Date</dt>
                <dd>{a.allocationDate}</dd>
              </div>
              {a.notes?.trim() ? (
                <div className="data-card-notes">
                  <dt>Notes</dt>
                  <dd>{a.notes}</dd>
                </div>
              ) : null}
            </dl>
            <div className="actions data-card-actions">
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => onEdit(a)}>
                Edit
              </button>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => onSold(a.id)}>
                Sold
              </button>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => onRelease(a.id)}
              >
                Release
              </button>
              <button
                type="button"
                className="btn btn-danger btn-sm"
                onClick={() => onDelete(a.id)}
              >
                Delete
              </button>
            </div>
          </article>
        ))}
      </div>

      <div className="table-wrap desktop-only">
        <table className="data">
          <thead>
            <tr>
              <th>Person/Group</th>
              <th>Row</th>
              <th>Seat Numbers</th>
              <th>Total</th>
              <th>Payment</th>
              <th>Package</th>
              <th>Date</th>
              <th>Notes</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((a) => (
              <tr key={a.id}>
                <td>
                  <div>{a.personName}</div>
                  {a.contact ? (
                    <div style={{ fontSize: 12, color: 'var(--muted)' }}>{a.contact}</div>
                  ) : null}
                </td>
                <td>{rowsLabel(a)}</td>
                <td>{formatAllocationSeats(a)}</td>
                <td>{a.seatIds.length}</td>
                <td>
                  <span className={`badge ${paymentBadgeClass(a.paymentStatus)}`}>
                    {a.paymentStatus}
                  </span>
                </td>
                <td>{packageLabel(a.celebrationPackage ?? '')}</td>
                <td>{a.allocationDate}</td>
                <td>{a.notes ?? '—'}</td>
                <td>
                  <div className="actions">
                    <button type="button" className="btn btn-ghost btn-sm" onClick={() => onEdit(a)}>
                      Edit
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => onSold(a.id)}
                    >
                      Sold
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => onRelease(a.id)}
                    >
                      Release
                    </button>
                    <button
                      type="button"
                      className="btn btn-danger btn-sm"
                      onClick={() => onDelete(a.id)}
                    >
                      Delete
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
