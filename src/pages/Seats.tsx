import { FileDown, FileSpreadsheet, Sofa } from 'lucide-react';
import { useMemo, useState } from 'react';
import { AllocationModal, type AllocationFormValues } from '../components/AllocationModal';
import { AllocationTable } from '../components/AllocationTable';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { SeatingChart } from '../components/SeatingChart';
import { StatCard } from '../components/StatCard';
import { useToast } from '../components/Toast';
import { useApp } from '../context/AppContext';
import { useGuests } from '../hooks/useGuests';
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
  const { guests } = useGuests();
  const { toast } = useToast();
  const [selected, setSelected] = useState<string[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Allocation | null>(null);
  const [editStatus, setEditStatus] = useState<SeatStatus>('allocated');
  const [seatEditId, setSeatEditId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState<{
    title: string;
    message: string;
    action: () => void;
  } | null>(null);

  const seatEditing = useMemo(
    () => data.allocations.find((a) => a.id === seatEditId) ?? null,
    [data.allocations, seatEditId]
  );

  const chartSeatStates = useMemo(() => {
    if (!seatEditing) return data.seats;
    const next = { ...data.seats };
    for (const id of seatEditing.seatIds) {
      next[id] = { status: 'available', allocationId: seatEditing.id };
    }
    return next;
  }, [data.seats, seatEditing]);

  const availableGuests = useMemo(() => {
    const allocatedNames = new Set(
      data.allocations
        .filter((a) => a.id !== editing?.id)
        .map((a) => a.personName.trim().toLowerCase())
        .filter(Boolean)
    );
    return guests.filter((g) => !allocatedNames.has(g.name.trim().toLowerCase()));
  }, [guests, data.allocations, editing?.id]);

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

  const beginEdit = (alloc: Allocation) => {
    const status = alloc.seatIds[0] ? data.seats[alloc.seatIds[0]]?.status : 'allocated';
    setSeatEditId(null);
    setEditing(alloc);
    setEditStatus(status ?? 'allocated');
    setSelected([...alloc.seatIds]);
    setModalOpen(true);
  };

  const openOccupied = (seatId: string) => {
    if (seatEditId) return;
    const state = data.seats[seatId];
    if (!state?.allocationId) return;
    const alloc = data.allocations.find((a) => a.id === state.allocationId);
    if (!alloc) return;
    beginEdit(alloc);
  };

  const openAllocate = () => {
    if (seatEditId) {
      toast('Finish or cancel seat editing first');
      return;
    }
    if (!selected.length) {
      toast('Select available seats first');
      return;
    }
    setEditing(null);
    setModalOpen(true);
  };

  const startSeatEdit = () => {
    if (!editing) return;
    setSelected([...editing.seatIds]);
    setSeatEditId(editing.id);
    setModalOpen(false);
  };

  const cancelSeatEdit = () => {
    setSeatEditId(null);
    setSelected([]);
    setEditing(null);
  };

  const saveSeatEdit = () => {
    if (!seatEditing) return;
    if (!selected.length) {
      toast('Select at least one seat');
      return;
    }
    setBusy(true);
    void updateAllocation(seatEditing.id, {
      personName: seatEditing.personName,
      contact: seatEditing.contact,
      seatIds: selected,
      allocationDate: seatEditing.allocationDate,
      paymentStatus: seatEditing.paymentStatus,
      notes: seatEditing.notes,
      screenNumber: seatEditing.screenNumber,
      showTime: seatEditing.showTime,
      status: editStatus === 'sold' ? 'sold' : 'allocated',
    }).then((res) => {
      setBusy(false);
      if (!res.ok) {
        toast(res.error ?? 'Could not update seats');
        return;
      }
      toast('Seats updated');
      setSeatEditId(null);
      setEditing(null);
      setSelected([]);
    });
  };

  const handleSubmit = (values: AllocationFormValues) => {
    void (async () => {
      setBusy(true);
      if (editing) {
        const res = await updateAllocation(editing.id, {
          personName: values.personName,
          contact: values.contact,
          seatIds: values.seatIds.length ? values.seatIds : editing.seatIds,
          allocationDate: values.allocationDate,
          paymentStatus: values.paymentStatus,
          notes: values.notes,
          status: values.status,
        });
        setBusy(false);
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
          notes: values.notes,
        });
        setBusy(false);
        if (!res.ok) {
          toast(res.error ?? 'Allocation failed');
          return;
        }
        toast('Seats allocated');
        setSelected([]);
      }
      setModalOpen(false);
      setEditing(null);
      setSeatEditId(null);
    })();
  };

  return (
    <div className="seats-page">
      <section className="seats-hero" aria-label="Seat booking overview">
        <div className="seats-hero-copy">
          <p className="stat-label">INOX Himalaya Mall</p>
          <h3 className="seats-hero-title">
            <Sofa size={22} aria-hidden />
            House map
          </h3>
          <p className="page-sub" style={{ margin: 0 }}>
            Tap free seats to allocate · tap filled seats to edit
          </p>
        </div>
        <div className="seats-hero-meter">
          <div className="dashboard-meter-top">
            <span>House fill</span>
            <strong>{seatStats.occupancy}%</strong>
          </div>
          <div className="progress seats-hero-progress">
            <span style={{ width: `${seatStats.occupancy}%` }} />
          </div>
          <div className="seats-hero-meta">
            <span>{seatStats.available} free</span>
            <span>{seatStats.allocated + seatStats.sold} taken</span>
          </div>
        </div>
      </section>

      <div className="seats-stat-grid">
        <StatCard label="Capacity" value={seatStats.total} />
        <StatCard label="Available" value={seatStats.available} />
        <StatCard label="Allocated" value={seatStats.allocated} />
        <StatCard label="Sold" value={seatStats.sold} />
        <StatCard label="Occupancy" value={`${seatStats.occupancy}%`} />
      </div>

      <div className="card seat-chart-card seats-chart-panel">
        <div className="toolbar seats-chart-toolbar">
          <div>
            <h3 className="section-title" style={{ margin: 0 }}>
              Seating Chart
            </h3>
            <p className="page-sub">Screen at the bottom · swipe to scan rows</p>
          </div>
          <div className="actions">
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => void exportSeatsPdf(data, seatStats)}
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

        {seatEditing ? (
          <div className="card seat-edit-banner" role="status">
            <div>
              <strong>Editing seats for {seatEditing.personName}</strong>
              <p className="page-sub" style={{ marginTop: 4 }}>
                Select available seats (or deselect current ones), then tap Update Seats.
              </p>
            </div>
            <div className="actions">
              <button
                type="button"
                className="btn btn-ghost"
                disabled={busy}
                onClick={cancelSeatEdit}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn btn-primary"
                disabled={busy || selected.length === 0}
                onClick={saveSeatEdit}
              >
                {busy ? 'Saving…' : 'Update Seats'}
              </button>
            </div>
          </div>
        ) : null}

        <SeatingChart
          seatStates={chartSeatStates}
          selected={selected}
          editableSeatIds={seatEditing?.seatIds}
          onToggle={toggle}
          onOccupiedClick={openOccupied}
        />

        <div className="card sticky-action-bar seats-action-bar">
          <div className="toolbar sticky-action-inner" style={{ marginBottom: 0 }}>
            <div className="sticky-action-copy">
              <div className="stat-label">Selected ({selected.length})</div>
              <div className="chip-row" style={{ marginTop: 8 }}>
                {selectedLabels.length === 0 ? (
                  <span className="empty" style={{ padding: 0 }}>No seats selected</span>
                ) : (
                  selectedLabels.map((l) => (
                    <span key={l} className="chip">
                      {l}
                    </span>
                  ))
                )}
              </div>
            </div>
            {!seatEditId ? (
              <div className="actions sticky-action-buttons">
                <button type="button" className="btn btn-ghost" onClick={() => setSelected([])}>
                  Clear
                </button>
                <button type="button" className="btn btn-primary" onClick={openAllocate}>
                  Allocate
                </button>
              </div>
            ) : null}
          </div>
        </div>
      </div>

      <div className="card seats-alloc-panel">
        <div className="seats-alloc-head">
          <div>
            <p className="stat-label">Bookings</p>
            <h3 className="section-title" style={{ margin: 0 }}>
              Allocations
            </h3>
          </div>
          <span className="seats-alloc-count">
            {data.allocations.length} group{data.allocations.length === 1 ? '' : 's'}
          </span>
        </div>
        <AllocationTable
          allocations={data.allocations}
          onEdit={beginEdit}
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
        guests={availableGuests}
        open={modalOpen}
        title={editing ? 'Edit allocation' : 'Allocate seats'}
        seatIds={editing ? editing.seatIds : selected}
        initial={editing}
        initialStatus={editStatus}
        onClose={() => {
          setModalOpen(false);
          setEditing(null);
        }}
        onSubmit={handleSubmit}
        onChangeSeats={editing ? startSeatEdit : undefined}
        extraActions={
          editing ? (
            <>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                disabled={busy}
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
                disabled={busy}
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
