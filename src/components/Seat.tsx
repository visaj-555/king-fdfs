import type { SeatDef, SeatStatus } from '../types';

interface Props {
  seat: SeatDef;
  status: SeatStatus;
  selected: boolean;
  onClick: () => void;
}

export function Seat({ seat, status, selected, onClick }: Props) {
  const className = [
    'seat',
    selected ? 'selected' : status,
    seat.bestseller ? 'bestseller' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <button
      type="button"
      className={className}
      onClick={onClick}
      title={`${seat.row}${seat.number}${seat.bestseller ? ' · Bestseller' : ''} · ${status}`}
      aria-label={`Seat ${seat.row}${seat.number}, ${selected ? 'selected' : status}`}
      aria-pressed={selected}
    >
      {seat.number}
    </button>
  );
}
