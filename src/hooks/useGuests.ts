import { useCallback, useEffect, useState } from 'react';
import type { GuestRegistration, GuestSheetState } from '../types';
import {
  clearGuestSheet,
  loadGuestSheet,
  parseGuestsExcel,
  saveGuestSheet,
} from '../utils/guestExcel';

export type GuestInput = Omit<GuestRegistration, 'id'>;

const SYNC_EVENT = 'king-fdfs-guests-changed';

function formatNow() {
  return new Date().toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

function persist(next: GuestSheetState | null) {
  if (next) saveGuestSheet(next);
  else clearGuestSheet();
  window.dispatchEvent(new Event(SYNC_EVENT));
}

export function useGuests() {
  const [sheet, setSheet] = useState<GuestSheetState | null>(() => loadGuestSheet());

  useEffect(() => {
    const sync = () => setSheet(loadGuestSheet());
    window.addEventListener(SYNC_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(SYNC_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  const update = useCallback((next: GuestSheetState | null) => {
    setSheet(next);
    persist(next);
  }, []);

  const importFile = useCallback(
    async (file: File) => {
      const guests = await parseGuestsExcel(file);
      if (guests.length > 0) {
        update({ fileName: file.name, uploadedAt: formatNow(), guests });
      }
      return guests.length;
    },
    [update]
  );

  const addGuest = useCallback(
    (input: GuestInput) => {
      const guest: GuestRegistration = {
        ...input,
        timestamp: input.timestamp || formatNow(),
        id: crypto.randomUUID(),
      };
      const base = sheet ?? { fileName: 'Manual entries', uploadedAt: formatNow(), guests: [] };
      update({ ...base, guests: [guest, ...base.guests] });
    },
    [sheet, update]
  );

  const updateGuest = useCallback(
    (id: string, input: GuestInput) => {
      if (!sheet) return;
      update({
        ...sheet,
        guests: sheet.guests.map((g) => (g.id === id ? { ...input, id } : g)),
      });
    },
    [sheet, update]
  );

  const removeGuest = useCallback(
    (id: string) => {
      if (!sheet) return;
      update({ ...sheet, guests: sheet.guests.filter((g) => g.id !== id) });
    },
    [sheet, update]
  );

  const clearAll = useCallback(() => update(null), [update]);

  return {
    sheet,
    guests: sheet?.guests ?? [],
    importFile,
    addGuest,
    updateGuest,
    removeGuest,
    clearAll,
  };
}
