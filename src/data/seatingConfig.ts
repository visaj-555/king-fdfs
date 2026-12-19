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
        (bestsellerExtra?.includes(number) ?? false);
      seats.push({ id, row, number, section, bestseller: isBestseller || undefined });
    }
  }
  return seats;
}

type SectionRange = { start: number; end: number; section: SeatDef['section'] };

const FULL_ROW: SectionRange[] = [
  { start: 1, end: 5, section: 'left' },
  { start: 6, end: 16, section: 'center' },
  { start: 17, end: 19, section: 'right' },
];

const NO_RIGHT_ROW: SectionRange[] = [
  { start: 1, end: 5, section: 'left' },
  { start: 6, end: 16, section: 'center' },
];

// Total 266: A 24 · B–E 4×19 · F–M 8×16 · N–O 2×19
const ROW_LAYOUT: Record<string, SectionRange[]> = {
  A: [
    { start: 1, end: 5, section: 'left' },
    { start: 6, end: 16, section: 'center' },
    { start: 17, end: 24, section: 'right' },
  ],
  B: FULL_ROW,
  C: FULL_ROW,
  D: FULL_ROW,
  E: FULL_ROW,
  F: NO_RIGHT_ROW,
  G: NO_RIGHT_ROW,
  H: NO_RIGHT_ROW,
  I: NO_RIGHT_ROW,
  J: NO_RIGHT_ROW,
  K: NO_RIGHT_ROW,
  L: NO_RIGHT_ROW,
  M: NO_RIGHT_ROW,
  N: FULL_ROW,
  O: FULL_ROW,
};

/** Rows drawn as one unbroken run of seats, with no aisles. */
export const CONTINUOUS_ROWS = new Set(['A']);

export const ROW_ORDER = Object.keys(ROW_LAYOUT);

export const SEATING_LAYOUT: SeatDef[] = ROW_ORDER.flatMap((row) =>
  makeSeats(row, ROW_LAYOUT[row])
);

export const SEAT_MAP = Object.fromEntries(SEATING_LAYOUT.map((s) => [s.id, s]));

export const TOTAL_CAPACITY = SEATING_LAYOUT.length;

export const ROW_TIERS: Record<string, string> = {
  A: '₹340 Prime Plus',
  B: '₹340 Prime Plus',
  C: '₹340 Prime Plus',
  D: '₹320 Prime',
  E: '₹320 Prime',
  F: '₹320 Prime / ₹360 Picture Perfect',
  G: '₹320 Prime / ₹360 Picture Perfect',
  H: '₹280 Classic Plus / ₹360 Picture Perfect',
  I: '₹280 Classic',
  J: '₹280 Classic',
  K: '₹280 Classic',
  L: '₹280 Classic',
  M: '₹280 Classic',
  N: '₹280 Classic',
  O: '₹280 Classic',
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
