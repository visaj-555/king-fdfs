import { DEFAULT_CATEGORIES, SEATING_LAYOUT } from '../data/seatingConfig';
import type { AppData, SeatState } from '../types';
import { packageFromFlags } from './packages';

export const STORAGE_KEY = 'king-fdfs-data-v1';
export const DATA_VERSION = 1;

export function createDefaultSeats(): Record<string, SeatState> {
  return Object.fromEntries(
    SEATING_LAYOUT.map((s) => [s.id, { status: 'available' as const }])
  );
}

export function createDefaultData(): AppData {
  return {
    version: DATA_VERSION,
    seats: createDefaultSeats(),
    allocations: [],
    tasks: [],
    categories: [...DEFAULT_CATEGORIES],
    notes: [],
  };
}

export function loadData(): AppData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultData();
    const parsed = JSON.parse(raw) as AppData;
    if (!validateAppData(parsed)) return createDefaultData();
    // Merge seat map so new seats from config appear without wiping status
    const seats = createDefaultSeats();
    for (const [id, state] of Object.entries(parsed.seats ?? {})) {
      if (seats[id]) seats[id] = state;
    }
    const allocations = (parsed.allocations ?? []).map((a) => {
      const legacy = a as {
        beverages?: boolean;
        merchandise?: boolean;
        celebrationPackage?: AppData['allocations'][number]['celebrationPackage'];
      };
      return {
        ...a,
        celebrationPackage:
          legacy.celebrationPackage ??
          packageFromFlags(Boolean(legacy.beverages), Boolean(legacy.merchandise)),
        screenNumber: a.screenNumber?.trim() || undefined,
        showTime: a.showTime?.trim() || undefined,
      };
    });
    return {
      ...createDefaultData(),
      ...parsed,
      seats,
      allocations,
      categories: parsed.categories?.length ? parsed.categories : [...DEFAULT_CATEGORIES],
    };
  } catch {
    return createDefaultData();
  }
}

export function saveData(data: AppData): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...data, version: DATA_VERSION }));
}

export function validateAppData(data: unknown): data is AppData {
  if (!data || typeof data !== 'object') return false;
  const d = data as Record<string, unknown>;
  return (
    typeof d.version === 'number' &&
    typeof d.seats === 'object' &&
    Array.isArray(d.allocations) &&
    Array.isArray(d.tasks) &&
    Array.isArray(d.categories) &&
    Array.isArray(d.notes)
  );
}

export function uid(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}
