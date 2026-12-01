import type { SeatDef } from '../types';

/** INOX Himalaya Mall seating layout (from seat-map.webp) */
const BESTSELLER_CENTER = new Set(['08', '09', '10', '11']);
const BESTSELLER_ROWS = new Set(['H', 'I', 'J', 'K', 'L', 'M']);

function pad(n: number): string {
  return String(n).padStart(2, '0');
}

function makeSeats(
  row: string,
  ranges: { start: number; end: number; section: SeatDef['section'] }[],
  bestsellerExtra?: string[]
): SeatDef[] {
  const seats: SeatDef[] = [];
  for (const { start, end, section } of ranges) {
    for (let n = start; n <= end; n++) {
      const number = pad(n);
      const id = `${row}${number}`;
      const isBestseller =
        (BESTSELLER_ROWS.has(row) && section === 'center' && BESTSELLER_CENTER.has(number)) ||
        (row === 'M' && section === 'right') ||
        (bestsellerExtra?.includes(number) ?? false);
      seats.push({ id, row, number, section, bestseller: isBestseller || undefined });
    }
  }
  return seats;
}

const ROW_LAYOUT: Record<string, { start: number; end: number; section: SeatDef['section'] }[]> = {
  // Row A: 01–09 left, 10–14 center, 15–24 right
  A: [
    { start: 1, end: 9, section: 'left' },
    { start: 10, end: 14, section: 'center' },
    { start: 15, end: 24, section: 'right' },
  ],
  // Rows B–E: 01–03 left, 04–14 center, 15–19 right
  B: [
    { start: 1, end: 3, section: 'left' },
    { start: 4, end: 14, section: 'center' },
    { start: 15, end: 19, section: 'right' },
  ],
  C: [
    { start: 1, end: 3, section: 'left' },
    { start: 4, end: 14, section: 'center' },
    { start: 15, end: 19, section: 'right' },
  ],
  D: [
    { start: 1, end: 3, section: 'left' },
    { start: 4, end: 14, section: 'center' },
    { start: 15, end: 19, section: 'right' },
  ],
  E: [
    { start: 1, end: 3, section: 'left' },
    { start: 4, end: 14, section: 'center' },
    { start: 15, end: 19, section: 'right' },
  ],
  // Rows F–M: no left section — 04–14 center, 15–19 right
  F: [
    { start: 4, end: 14, section: 'center' },
    { start: 15, end: 19, section: 'right' },
  ],
  G: [
    { start: 4, end: 14, section: 'center' },
    { start: 15, end: 19, section: 'right' },
  ],
  H: [
    { start: 4, end: 14, section: 'center' },
    { start: 15, end: 19, section: 'right' },
  ],
  I: [
    { start: 4, end: 14, section: 'center' },
    { start: 15, end: 19, section: 'right' },
  ],
  J: [
    { start: 4, end: 14, section: 'center' },
    { start: 15, end: 19, section: 'right' },
  ],
  K: [
    { start: 4, end: 14, section: 'center' },
    { start: 15, end: 19, section: 'right' },
  ],
  L: [
    { start: 4, end: 14, section: 'center' },
    { start: 15, end: 19, section: 'right' },
  ],
  M: [
    { start: 4, end: 14, section: 'center' },
    { start: 15, end: 19, section: 'right' },
  ],
  // Rows N–O: 01–03 left, 04–14 center, 15–19 right
  N: [
    { start: 1, end: 3, section: 'left' },
    { start: 4, end: 14, section: 'center' },
    { start: 15, end: 19, section: 'right' },
  ],
  O: [
    { start: 1, end: 3, section: 'left' },
    { start: 4, end: 14, section: 'center' },
    { start: 15, end: 19, section: 'right' },
  ],
};

export const ROW_ORDER = Object.keys(ROW_LAYOUT);

export const SEATING_LAYOUT: SeatDef[] = ROW_ORDER.flatMap((row) =>
  makeSeats(row, ROW_LAYOUT[row])
);

export const SEAT_MAP = Object.fromEntries(SEATING_LAYOUT.map((s) => [s.id, s]));

export const TOTAL_CAPACITY = SEATING_LAYOUT.length;

export const ROW_TIERS: Record<string, string> = {
  A: '₹99 Prime Plus',
  B: '₹99 Prime Plus',
  C: '₹99 Prime Plus',
  D: 'Prime / Picture Perfect',
  E: 'Prime / Picture Perfect',
  F: 'Prime / Classic Plus',
  G: 'Prime / Classic Plus',
  H: '₹99 Classic Plus',
  I: '₹99 Classic Plus',
  J: '₹99 Classic Plus',
  K: '₹99 Classic Plus',
  L: '₹99 Classic Plus',
  M: '₹99 Classic Plus',
  N: '₹99 Classic',
  O: '₹99 Classic',
};

export const DEFAULT_CATEGORIES = [
  'Posters & Promotion',
  'Tickets & Bookings',
  'Decorations',
  'Event Arrangements',
  'Food & Refreshments',
  'Transportation',
  'Fan Club Coordination',
  'Photography & Videography',
  'Miscellaneous',
];

export function getRowSections(row: string) {
  return ROW_LAYOUT[row] ?? [];
}
