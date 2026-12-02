import { useMemo, useState } from 'react';
import type { Allocation } from '../types';
import { formatAllocationSeats } from '../utils/export';
import { SEAT_MAP } from '../data/seatingConfig';

interface Props {
  allocations: Allocation[];
  onEdit: (a: Allocation) => void;
  onSold: (id: string) => void;
  onRelease: (id: string) => void;
  onDelete: (id: string) => void;
}

type SortKey = 'personName' | 'allocationDate' | 'paymentStatus' | 'total';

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

  return (
    <div>
      <div className="toolbar">
        <div className="field" style={{ flex: 1, minWidth: 160 }}>
          <label htmlFor="alloc-search">Search</label>
          <input
            id="alloc-search"
            placeholder="Name, contact, seat…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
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

      {rows.length === 0 ? (
        <p className="empty">No allocations found.</p>
      ) : (
        <div className="table-wrap">
          <table className="data">
            <thead>
              <tr>
                <th>Person/Group</th>
                <th>Row</th>
                <th>Seat Numbers</th>
                <th>Total</th>
                <th>Payment</th>
                <th>Add-ons</th>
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
                    <span
                      className={`badge ${
                        a.paymentStatus === 'Paid'
                          ? 'badge-paid'
                          : a.paymentStatus === 'Pending'
                            ? 'badge-pending'
                            : 'badge-na'
                      }`}
                    >
                      {a.paymentStatus}
                    </span>
                  </td>
                  <td>
                    {[
                      a.beverages ? '🥤' : null,
                      a.merchandise ? '🧢' : null,
                    ]
                      .filter(Boolean)
                      .join(' ') || '—'}
                  </td>
                  <td>{a.allocationDate}</td>
                  <td>{a.notes ?? '—'}</td>
                  <td>
                    <div className="actions">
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
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
