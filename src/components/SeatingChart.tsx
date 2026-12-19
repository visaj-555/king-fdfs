import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useMemo, useRef } from 'react';
import {
  CONTINUOUS_ROWS,
  getRowSections,
  ROW_ORDER,
  SEATING_LAYOUT,
} from '../data/seatingConfig';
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
  const scrollerRef = useRef<HTMLDivElement>(null);
  const editable = useMemo(() => new Set(editableSeatIds), [editableSeatIds]);

  const scrollByAmount = (direction: -1 | 1) => {
    const node = scrollerRef.current;
    if (!node) return;
    const step = Math.max(160, Math.round(node.clientWidth * 0.7));
    node.scrollBy({ left: direction * step, behavior: 'smooth' });
  };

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
    <div className="seat-chart-root">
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

      <div className="seat-scroll-shell">
        <button
          type="button"
          className="seat-scroll-btn seat-scroll-btn-left"
          aria-label="Scroll seats left"
          onClick={() => scrollByAmount(-1)}
        >
          <ChevronLeft size={20} aria-hidden />
        </button>

        <div
          className="seat-scroll"
          ref={scrollerRef}
          tabIndex={0}
          role="region"
          aria-label="Scrollable seating chart"
        >
          <div className="seat-chart" role="group" aria-label="Cinema seating chart">
            {ROW_ORDER.map((row) => {
              if (CONTINUOUS_ROWS.has(row)) {
                return (
                  <div className="seat-row" key={row}>
                    <div className="seat-row-label">{row}</div>
                    <div className="seat-row-body">
                      <div className="seat-section">
                        {SEATING_LAYOUT.filter((s) => s.row === row).map(renderSeat)}
                      </div>
                    </div>
                  </div>
                );
              }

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
                        {[1, 2, 3, 4, 5].map((i) => (
                          <div key={i} className="seat-spacer" />
                        ))}
                      </div>
                    )}
                    <div className="aisle" aria-hidden />
                    <div className="seat-section">{center.map(renderSeat)}</div>
                    {right.length > 0 ? (
                      <>
                        <div className="aisle" aria-hidden />
                        <div className="seat-section">{right.map(renderSeat)}</div>
                      </>
                    ) : null}
                  </div>
                </div>
              );
            })}
            <div className="screen-indicator">All eyes this way please · SCREEN</div>
          </div>
        </div>

        <button
          type="button"
          className="seat-scroll-btn seat-scroll-btn-right"
          aria-label="Scroll seats right"
          onClick={() => scrollByAmount(1)}
        >
          <ChevronRight size={20} aria-hidden />
        </button>
      </div>

      <p className="seat-scroll-hint">Swipe or use arrows to see all seats</p>
    </div>
  );
}
