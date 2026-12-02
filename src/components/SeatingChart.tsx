import { useMemo } from 'react';
import { getRowSections, ROW_ORDER, SEATING_LAYOUT } from '../data/seatingConfig';
import type { SeatDef, SeatStatus } from '../types';
import { Seat } from './Seat';

interface Props {
  seatStates: Record<string, { status: SeatStatus }>;
  selected: string[];
  editableSeatIds?: string[];
  onToggle: (seatId: string) => void;
  onOccupiedClick: (seatId: string) => void;
}

function seatsFor(row: string, section: SeatDef['section']) {
  return SEATING_LAYOUT.filter((s) => s.row === row && s.section === section);
}

export function SeatingChart({
  seatStates,
  selected,
  editableSeatIds = [],
  onToggle,
  onOccupiedClick,
}: Props) {
  const editable = useMemo(() => new Set(editableSeatIds), [editableSeatIds]);

  const renderSeat = (seat: SeatDef) => {
    const status = seatStates[seat.id]?.status ?? 'available';
    const isSelected = selected.includes(seat.id);
    const canToggle =
      status === 'available' || isSelected || editable.has(seat.id);
    return (
      <Seat
        key={seat.id}
        seat={seat}
        status={status}
        selected={isSelected}
        onClick={() => (canToggle ? onToggle(seat.id) : onOccupiedClick(seat.id))}
      />
    );
  };

  return (
    <div>
      <div className="legend">
        <span className="legend-item">
          <span className="legend-swatch available" /> Available
        </span>
        <span className="legend-item">
          <span className="legend-swatch allocated" /> Allocated
        </span>
        <span className="legend-item">
          <span className="legend-swatch sold" /> Sold
        </span>
        <span className="legend-item">
          <span className="legend-swatch selected" /> Selected
        </span>
        <span className="legend-item">
          <span className="legend-swatch bestseller" /> Bestseller
        </span>
      </div>

      <div className="seat-scroll">
        <div className="seat-chart" role="group" aria-label="Cinema seating chart">
          {ROW_ORDER.map((row) => {
            const sections = getRowSections(row);
            const hasLeft = sections.some((s) => s.section === 'left');
            const left = seatsFor(row, 'left');
            const center = seatsFor(row, 'center');
            const right = seatsFor(row, 'right');

            return (
              <div className="seat-row" key={row}>
                <div className="seat-row-label">{row}</div>
                <div className="seat-row-body">
                  {hasLeft ? (
                    <div className="seat-section">{left.map(renderSeat)}</div>
                  ) : (
                    <div className="seat-section" aria-hidden>
                      {[1, 2, 3].map((i) => (
                        <div key={i} className="seat-spacer" />
                      ))}
                    </div>
                  )}
                  <div className="aisle" aria-hidden />
                  <div className="seat-section">{center.map(renderSeat)}</div>
                  <div className="aisle" aria-hidden />
                  <div className="seat-section">{right.map(renderSeat)}</div>
                </div>
              </div>
            );
          })}
          <div className="screen-indicator">All eyes this way please · SCREEN</div>
        </div>
      </div>
    </div>
  );
}
