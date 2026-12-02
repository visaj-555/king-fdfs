import { FileDown, FileSpreadsheet } from 'lucide-react';
import { useMemo, useState } from 'react';
import { AllocationModal, type AllocationFormValues } from '../components/AllocationModal';
import { AllocationTable } from '../components/AllocationTable';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { SeatingChart } from '../components/SeatingChart';
import { StatCard } from '../components/StatCard';
import { useToast } from '../components/Toast';
import { useApp } from '../context/AppContext';
import { SEAT_MAP } from '../data/seatingConfig';
import type { Allocation, SeatStatus } from '../types';
import { exportSeatsExcel, exportSeatsPdf } from '../utils/export';

export function Seats() {
  const {
    data,
    seatStats,
    allocateSeats,
    updateAllocation,
    markSold,
    releaseAllocation,
    deleteAllocation,
  } = useApp();
  const { toast } = useToast();
  const [selected, setSelected] = useState<string[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Allocation | null>(null);
  const [editStatus, setEditStatus] = useState<SeatStatus>('allocated');
  const [confirm, setConfirm] = useState<{
    title: string;
    message: string;
    action: () => void;
  } | null>(null);

  const selectedLabels = useMemo(
    () =>
      selected
        .map((id) => {
          const s = SEAT_MAP[id];
          return s ? `${s.row}${s.number}` : id;
        })
        .sort(),
    [selected]
  );

  const toggle = (id: string) => {
    setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const openOccupied = (seatId: string) => {
    const state = data.seats[seatId];
    if (!state?.allocationId) return;
    const alloc = data.allocations.find((a) => a.id === state.allocationId);
    if (!alloc) return;
    setEditing(alloc);
    setEditStatus(state.status);
    setModalOpen(true);
  };

  const openAllocate = () => {
    if (!selected.length) {
      toast('Select available seats first');
      return;
    }
    setEditing(null);
    setModalOpen(true);
  };

  const handleSubmit = (values: AllocationFormValues) => {
    void (async () => {
      if (editing) {
        const res = await updateAllocation(editing.id, {
          personName: values.personName,
          contact: values.contact,
          seatIds: values.seatIds,
          allocationDate: values.allocationDate,
          paymentStatus: values.paymentStatus,
          beverages: values.beverages,
          merchandise: values.merchandise,
          notes: values.notes,
          status: values.status,
        });
        if (!res.ok) {
          toast(res.error ?? 'Update failed');
          return;
        }
        toast('Allocation updated');
      } else {
        const res = await allocateSeats({
          personName: values.personName,
          contact: values.contact,
          seatIds: values.seatIds,
          allocationDate: values.allocationDate,
          paymentStatus: values.paymentStatus,
          beverages: values.beverages,
          merchandise: values.merchandise,
          notes: values.notes,
        });
        if (!res.ok) {
          toast(res.error ?? 'Allocation failed');
          return;
        }
        toast('Seats allocated');
        setSelected([]);
      }
      setModalOpen(false);
      setEditing(null);
    })();
  };

  return (
    <div className="grid" style={{ gap: '1.25rem' }}>
      <div className="grid grid-5" style={{ display: 'grid', gap: '1rem' }}>
        <StatCard label="Capacity" value={seatStats.total} />
        <StatCard label="Available" value={seatStats.available} />
        <StatCard label="Allocated" value={seatStats.allocated} />
        <StatCard label="Sold" value={seatStats.sold} />
        <StatCard label="Occupancy" value={`${seatStats.occupancy}%`} />
      </div>

      <div className="card">
        <div className="toolbar" style={{ justifyContent: 'space-between' }}>
          <div>
            <h3 className="section-title" style={{ margin: 0 }}>
              Seating Chart
            </h3>
            <p className="page-sub">INOX Himalaya Mall layout</p>
          </div>
          <div className="actions">
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => exportSeatsPdf(data, seatStats)}
            >
              <FileDown size={16} /> PDF
            </button>
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => exportSeatsExcel(data, seatStats)}
            >
              <FileSpreadsheet size={16} /> Excel
            </button>
          </div>
        </div>

        <SeatingChart
          seatStates={data.seats}
          selected={selected}
          onToggle={toggle}
          onOccupiedClick={openOccupied}
        />

        <div className="card" style={{ marginTop: '1rem', background: 'var(--bg-elevated)' }}>
          <div className="toolbar" style={{ marginBottom: 0 }}>
            <div style={{ flex: 1 }}>
              <div className="stat-label">Selected ({selected.length})</div>
              <div className="chip-row" style={{ marginTop: 8 }}>
                {selectedLabels.length === 0 ? (
                  <span className="empty">No seats selected</span>
                ) : (
                  selectedLabels.map((l) => (
                    <span key={l} className="chip">
                      {l}
                    </span>
                  ))
                )}
              </div>
            </div>
            <button type="button" className="btn btn-ghost" onClick={() => setSelected([])}>
              Clear
            </button>
            <button type="button" className="btn btn-primary" onClick={openAllocate}>
              Allocate
            </button>
          </div>
        </div>
      </div>

      <div className="card">
        <h3 className="section-title" style={{ marginTop: 0 }}>
          Allocations
        </h3>
        <AllocationTable
          allocations={data.allocations}
          onEdit={(a) => {
            const status = a.seatIds[0] ? data.seats[a.seatIds[0]]?.status : 'allocated';
            setEditing(a);
            setEditStatus(status ?? 'allocated');
            setModalOpen(true);
          }}
          onSold={(id) => {
            void markSold(id).then((res) =>
              toast(res.ok ? 'Marked as sold' : (res.error ?? 'Failed'))
            );
          }}
          onRelease={(id) =>
            setConfirm({
              title: 'Release seats?',
              message: 'This will free the seats and remove the allocation.',
              action: () => {
                void releaseAllocation(id).then((res) =>
                  toast(res.ok ? 'Seats released' : (res.error ?? 'Failed'))
                );
              },
            })
          }
          onDelete={(id) =>
            setConfirm({
              title: 'Delete allocation?',
              message: 'This cannot be undone.',
              action: () => {
                void deleteAllocation(id).then((res) =>
                  toast(res.ok ? 'Allocation deleted' : (res.error ?? 'Failed'))
                );
              },
            })
          }
        />
      </div>

      <AllocationModal
        open={modalOpen}
        title={editing ? 'Seat details' : 'Allocate seats'}
        seatIds={selected}
        initial={editing}
        initialStatus={editStatus}
        onClose={() => {
          setModalOpen(false);
          setEditing(null);
        }}
        onSubmit={handleSubmit}
        extraActions={
          editing ? (
            <>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => {
                  void markSold(editing.id).then((res) => {
                    toast(res.ok ? 'Marked as sold' : (res.error ?? 'Failed'));
                    if (res.ok) setModalOpen(false);
                  });
                }}
              >
                Mark Sold
              </button>
              <button
                type="button"
                className="btn btn-danger btn-sm"
                onClick={() => {
                  void releaseAllocation(editing.id).then((res) => {
                    toast(res.ok ? 'Released' : (res.error ?? 'Failed'));
                    if (res.ok) setModalOpen(false);
                  });
                }}
              >
                Release
              </button>
            </>
          ) : null
        }
      />

      <ConfirmDialog
        open={!!confirm}
        title={confirm?.title ?? ''}
        message={confirm?.message ?? ''}
        onCancel={() => setConfirm(null)}
        onConfirm={() => {
          confirm?.action();
          setConfirm(null);
        }}
      />
    </div>
  );
}
