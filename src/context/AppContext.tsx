import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { TOTAL_CAPACITY } from '../data/seatingConfig';
import type {
  Allocation,
  AppData,
  PaymentStatus,
  SeatStatus,
  Task,
} from '../types';
import {
  createDefaultData,
  loadData,
  saveData,
  uid,
  validateAppData,
} from '../utils/storage';

interface AllocateInput {
  personName: string;
  contact?: string;
  seatIds: string[];
  allocationDate: string;
  paymentStatus: PaymentStatus;
  beverages?: boolean;
  merchandise?: boolean;
  screenNumber?: string;
  showTime?: string;
  notes?: string;
  status?: SeatStatus;
}

interface AppContextValue {
  data: AppData;
  seatStats: {
    total: number;
    available: number;
    allocated: number;
    sold: number;
    occupancy: number;
  };
  taskStats: {
    total: number;
    todo: number;
    inProgress: number;
    done: number;
    completion: number;
  };
  allocateSeats: (input: AllocateInput) => { ok: boolean; error?: string };
  updateAllocation: (
    id: string,
    patch: Partial<Omit<Allocation, 'id' | 'createdAt'>> & { status?: SeatStatus }
  ) => { ok: boolean; error?: string };
  markSold: (allocationId: string) => void;
  releaseAllocation: (allocationId: string) => void;
  deleteAllocation: (allocationId: string) => void;
  addTask: (task: Omit<Task, 'id' | 'createdAt' | 'updatedAt'>) => void;
  updateTask: (id: string, patch: Partial<Task>) => void;
  deleteTask: (id: string) => void;
  addCategory: (name: string) => void;
  addNote: (title: string, content: string) => void;
  updateNote: (id: string, title: string, content: string) => void;
  deleteNote: (id: string) => void;
  exportJson: () => string;
  importJson: (json: string) => { ok: boolean; error?: string };
  resetData: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<AppData>(() => loadData());

  useEffect(() => {
    saveData(data);
  }, [data]);

  const seatStats = useMemo(() => {
    const values = Object.values(data.seats);
    const available = values.filter((s) => s.status === 'available').length;
    const allocated = values.filter((s) => s.status === 'allocated').length;
    const sold = values.filter((s) => s.status === 'sold').length;
    const total = TOTAL_CAPACITY;
    const occupancy = total ? Math.round(((allocated + sold) / total) * 100) : 0;
    return { total, available, allocated, sold, occupancy };
  }, [data.seats]);

  const taskStats = useMemo(() => {
    const total = data.tasks.length;
    const todo = data.tasks.filter((t) => t.status === 'Todo').length;
    const inProgress = data.tasks.filter((t) => t.status === 'In Progress').length;
    const done = data.tasks.filter((t) => t.status === 'Done').length;
    const completion = total ? Math.round((done / total) * 100) : 0;
    return { total, todo, inProgress, done, completion };
  }, [data.tasks]);

  const allocateSeats = useCallback((input: AllocateInput) => {
    if (!input.personName.trim()) return { ok: false, error: 'Name is required' };
    if (!input.seatIds.length) return { ok: false, error: 'Select at least one seat' };

    let error: string | undefined;
    setData((prev) => {
      for (const id of input.seatIds) {
        if (!prev.seats[id]) {
          error = `Invalid seat ${id}`;
          return prev;
        }
        if (prev.seats[id].status !== 'available') {
          error = `Seat ${id} is not available`;
          return prev;
        }
      }
      const now = new Date().toISOString();
      const allocation: Allocation = {
        id: uid(),
        personName: input.personName.trim(),
        contact: input.contact?.trim() || undefined,
        seatIds: [...input.seatIds],
        allocationDate: input.allocationDate || now.slice(0, 10),
        paymentStatus: input.paymentStatus,
        beverages: Boolean(input.beverages),
        merchandise: Boolean(input.merchandise),
        screenNumber: input.screenNumber?.trim() || undefined,
        showTime: input.showTime?.trim() || undefined,
        notes: input.notes?.trim() || undefined,
        createdAt: now,
        updatedAt: now,
      };
      const status: SeatStatus = input.status ?? 'allocated';
      const seats = { ...prev.seats };
      for (const id of input.seatIds) {
        seats[id] = { status, allocationId: allocation.id };
      }
      return {
        ...prev,
        seats,
        allocations: [allocation, ...prev.allocations],
      };
    });
    return error ? { ok: false, error } : { ok: true };
  }, []);

  const updateAllocation = useCallback(
    (
      id: string,
      patch: Partial<Omit<Allocation, 'id' | 'createdAt'>> & { status?: SeatStatus }
    ) => {
      let error: string | undefined;
      setData((prev) => {
        const existing = prev.allocations.find((a) => a.id === id);
        if (!existing) {
          error = 'Allocation not found';
          return prev;
        }
        const nextSeatIds = patch.seatIds ?? existing.seatIds;
        const seats = { ...prev.seats };

        // Release old seats first
        for (const sid of existing.seatIds) {
          if (seats[sid]?.allocationId === id) {
            seats[sid] = { status: 'available' };
          }
        }
        // Validate new seats
        for (const sid of nextSeatIds) {
          if (!seats[sid]) {
            error = `Invalid seat ${sid}`;
            return prev;
          }
          if (seats[sid].status !== 'available' && seats[sid].allocationId !== id) {
            error = `Seat ${sid} is not available`;
            return prev;
          }
        }
        if (error) return prev;

        const status: SeatStatus =
          patch.status ??
          (existing.seatIds[0] ? prev.seats[existing.seatIds[0]]?.status : 'allocated') ??
          'allocated';

        for (const sid of nextSeatIds) {
          seats[sid] = { status, allocationId: id };
        }

        const now = new Date().toISOString();
        const allocations = prev.allocations.map((a) =>
          a.id === id
            ? {
                ...a,
                personName: patch.personName?.trim() ?? a.personName,
                contact: patch.contact !== undefined ? patch.contact?.trim() || undefined : a.contact,
                seatIds: nextSeatIds,
                allocationDate: patch.allocationDate ?? a.allocationDate,
                paymentStatus: patch.paymentStatus ?? a.paymentStatus,
                beverages: patch.beverages ?? a.beverages,
                merchandise: patch.merchandise ?? a.merchandise,
                screenNumber:
                  patch.screenNumber !== undefined
                    ? patch.screenNumber.trim() || undefined
                    : a.screenNumber,
                showTime:
                  patch.showTime !== undefined
                    ? patch.showTime.trim() || undefined
                    : a.showTime,
                notes: patch.notes !== undefined ? patch.notes?.trim() || undefined : a.notes,
                updatedAt: now,
              }
            : a
        );
        return { ...prev, seats, allocations };
      });
      return error ? { ok: false, error } : { ok: true };
    },
    []
  );

  const markSold = useCallback((allocationId: string) => {
    setData((prev) => {
      const alloc = prev.allocations.find((a) => a.id === allocationId);
      if (!alloc) return prev;
      const seats = { ...prev.seats };
      for (const sid of alloc.seatIds) {
        seats[sid] = { status: 'sold', allocationId };
      }
      return {
        ...prev,
        seats,
        allocations: prev.allocations.map((a) =>
          a.id === allocationId ? { ...a, updatedAt: new Date().toISOString() } : a
        ),
      };
    });
  }, []);

  const releaseAllocation = useCallback((allocationId: string) => {
    setData((prev) => {
      const alloc = prev.allocations.find((a) => a.id === allocationId);
      if (!alloc) return prev;
      const seats = { ...prev.seats };
      for (const sid of alloc.seatIds) {
        if (seats[sid]?.allocationId === allocationId) {
          seats[sid] = { status: 'available' };
        }
      }
      return {
        ...prev,
        seats,
        allocations: prev.allocations.filter((a) => a.id !== allocationId),
      };
    });
  }, []);

  const deleteAllocation = releaseAllocation;

  const addTask = useCallback((task: Omit<Task, 'id' | 'createdAt' | 'updatedAt'>) => {
    const now = new Date().toISOString();
    setData((prev) => ({
      ...prev,
      tasks: [{ ...task, id: uid(), createdAt: now, updatedAt: now }, ...prev.tasks],
    }));
  }, []);

  const updateTask = useCallback((id: string, patch: Partial<Task>) => {
    setData((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) =>
        t.id === id ? { ...t, ...patch, id: t.id, updatedAt: new Date().toISOString() } : t
      ),
    }));
  }, []);

  const deleteTask = useCallback((id: string) => {
    setData((prev) => ({ ...prev, tasks: prev.tasks.filter((t) => t.id !== id) }));
  }, []);

  const addCategory = useCallback((name: string) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    setData((prev) =>
      prev.categories.includes(trimmed)
        ? prev
        : { ...prev, categories: [...prev.categories, trimmed] }
    );
  }, []);

  const addNote = useCallback((title: string, content: string) => {
    const now = new Date().toISOString();
    setData((prev) => ({
      ...prev,
      notes: [
        { id: uid(), title: title.trim(), content: content.trim(), createdAt: now, updatedAt: now },
        ...prev.notes,
      ],
    }));
  }, []);

  const updateNote = useCallback((id: string, title: string, content: string) => {
    setData((prev) => ({
      ...prev,
      notes: prev.notes.map((n) =>
        n.id === id
          ? {
              ...n,
              title: title.trim(),
              content: content.trim(),
              updatedAt: new Date().toISOString(),
            }
          : n
      ),
    }));
  }, []);

  const deleteNote = useCallback((id: string) => {
    setData((prev) => ({ ...prev, notes: prev.notes.filter((n) => n.id !== id) }));
  }, []);

  const exportJson = useCallback(() => JSON.stringify(data, null, 2), [data]);

  const importJson = useCallback((json: string) => {
    try {
      const parsed = JSON.parse(json) as AppData;
      if (!validateAppData(parsed)) return { ok: false, error: 'Invalid data format' };
      const seats = createDefaultData().seats;
      for (const [id, state] of Object.entries(parsed.seats ?? {})) {
        if (seats[id]) seats[id] = state;
      }
      setData({ ...parsed, seats, version: 1 });
      return { ok: true };
    } catch {
      return { ok: false, error: 'Invalid JSON' };
    }
  }, []);

  const resetData = useCallback(() => {
    setData(createDefaultData());
  }, []);

  const value: AppContextValue = {
    data,
    seatStats,
    taskStats,
    allocateSeats,
    updateAllocation,
    markSold,
    releaseAllocation,
    deleteAllocation,
    addTask,
    updateTask,
    deleteTask,
    addCategory,
    addNote,
    updateNote,
    deleteNote,
    exportJson,
    importJson,
    resetData,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
