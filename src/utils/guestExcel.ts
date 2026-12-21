import * as XLSX from 'xlsx';
import type { GuestRegistration, GuestSheetState } from '../types';

const GUESTS_STORAGE_KEY = 'king-fdfs-guests-v1';

function normalizeHeader(header: string): string {
  return header.trim().toLowerCase().replace(/\s+/g, ' ');
}

function findColumnValue(
  row: Record<string, unknown>,
  matchers: ((normalizedKey: string) => boolean)[]
): unknown {
  const entries = Object.entries(row);
  for (const match of matchers) {
    const found = entries.find(([key]) => match(normalizeHeader(key)));
    if (found) return found[1];
  }
  return undefined;
}

function formatExcelTimestamp(value: unknown): string {
  if (value === null || value === undefined || value === '') return '';

  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return value.toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });
  }

  if (typeof value === 'number' && Number.isFinite(value)) {
    const parsed = XLSX.SSF.parse_date_code(value);
    if (parsed) {
      const dt = new Date(
        parsed.y,
        parsed.m - 1,
        parsed.d,
        parsed.H,
        parsed.M,
        Math.floor(parsed.S)
      );
      if (!Number.isNaN(dt.getTime())) {
        return dt.toLocaleString('en-IN', {
          day: '2-digit',
          month: 'short',
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
          hour12: true,
        });
      }
    }
  }

  return String(value).trim();
}

function formatPhone(value: unknown): string {
  if (value === null || value === undefined || value === '') return '';
  if (typeof value === 'number' && Number.isFinite(value)) {
    return Math.round(value).toString();
  }
  const str = String(value).trim();
  if (/^\d+(\.\d+)?e[+-]?\d+$/i.test(str)) {
    const num = Number(str);
    if (Number.isFinite(num)) return Math.round(num).toString();
  }
  return str;
}

function parseSeats(value: unknown): number {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return Math.max(0, Math.round(value));
  }
  const str = String(value ?? '').trim();
  const match = str.match(/\d+/);
  return match ? Number.parseInt(match[0], 10) : 0;
}

export async function parseGuestsExcel(file: File): Promise<GuestRegistration[]> {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'array', cellDates: false });
  const firstSheetName = workbook.SheetNames[0];
  if (!firstSheetName) {
    throw new Error('The uploaded workbook has no sheets.');
  }

  const sheet = workbook.Sheets[firstSheetName];
  const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, {
    defval: '',
    raw: true,
  });

  const guests: GuestRegistration[] = [];

  rows.forEach((row, index) => {
    const rawTimestamp = findColumnValue(row, [
      (k) => k === 'timestamp',
      (k) => k.includes('timestamp'),
      (k) => k.includes('date') || k.includes('time'),
    ]);

    const rawName = findColumnValue(row, [
      (k) => k === 'name',
      (k) => k === 'full name',
      (k) => k.includes('name'),
    ]);

    const rawSeats = findColumnValue(row, [
      (k) => k.includes('how many') && k.includes('seat'),
      (k) => k.includes('no of seat') || k.includes('number of seat'),
      (k) => k === 'seats' || k.includes('seat'),
    ]);

    const rawPhone = findColumnValue(row, [
      (k) => k === 'phone number',
      (k) => k.includes('phone') || k.includes('mobile') || k.includes('contact'),
    ]);

    const rawNotes = findColumnValue(row, [
      (k) => k === 'additional note' || k === 'additional notes',
      (k) => k.includes('additional') && k.includes('note'),
      (k) => k === 'notes' || k === 'note' || k.includes('note'),
    ]);

    const name = String(rawName ?? '').trim();
    const phone = formatPhone(rawPhone);
    const notes = String(rawNotes ?? '').trim();
    const timestamp = formatExcelTimestamp(rawTimestamp);
    const seats = parseSeats(rawSeats);

    if (!name && !phone && !notes && seats === 0) return;

    guests.push({
      id: `guest-${index + 1}-${Date.now()}`,
      timestamp,
      name,
      seats,
      phone,
      notes,
    });
  });

  return guests;
}

export function loadGuestSheet(): GuestSheetState | null {
  try {
    const raw = localStorage.getItem(GUESTS_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as GuestSheetState;
    if (!parsed || !Array.isArray(parsed.guests)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function saveGuestSheet(state: GuestSheetState): void {
  localStorage.setItem(GUESTS_STORAGE_KEY, JSON.stringify(state));
}

export function clearGuestSheet(): void {
  localStorage.removeItem(GUESTS_STORAGE_KEY);
}
