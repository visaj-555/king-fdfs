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
import {
  fetchBookingState,
  fetchShowDetails,
  rpcAllocate,
  rpcCancel,
  rpcMarkSold,
  rpcUpdateBooking,
  rpcUpdateShowDetails,
  type ShowDetails,
} from '../lib/bookings';
import { supabase } from '../lib/supabase';
import type {
  Allocation,
  AppData,
  PaymentStatus,
  SeatStatus,
  Task,
} from '../types';
import {
  createDefaultData,
  createDefaultSeats,
  loadData,
  saveData,
  uid,
  validateAppData,
} from '../utils/storage';
import { useAuth } from './AuthContext';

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

type AsyncResult = Promise<{ ok: boolean; error?: string }>;

interface AppContextValue {
  data: AppData;
  loading: boolean;
  syncError: string | null;
  showDetails: ShowDetails;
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
  refreshBookings: () => Promise<void>;
  updateShowDetails: (input: ShowDetails) => AsyncResult;
  allocateSeats: (input: AllocateInput) => AsyncResult;
  updateAllocation: (
    id: string,
    patch: Partial<Omit<Allocation, 'id' | 'createdAt'>> & { status?: SeatStatus }
  ) => AsyncResult;
  markSold: (allocationId: string) => AsyncResult;
  releaseAllocation: (allocationId: string) => AsyncResult;
  deleteAllocation: (allocationId: string) => AsyncResult;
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

function localSlice(data: AppData): Pick<AppData, 'tasks' | 'categories' | 'notes' | 'version'> {
  return {
    version: data.version,
    tasks: data.tasks,
    categories: data.categories,
    notes: data.notes,
  };
}

export function AppProvider({ children }: { children: ReactNode }) {
  const { session, isAdmin } = useAuth();
  const local = useMemo(() => loadData(), []);
  const [data, setData] = useState<AppData>(() => ({
    ...createDefaultData(),
    ...localSlice(local),
    seats: createDefaultSeats(),
    allocations: [],
  }));
  const [loading, setLoading] = useState(true);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [showDetails, setShowDetails] = useState<ShowDetails>({
    screenNumber: '',
    showTime: '',
  });

  useEffect(() => {
    saveData({
      ...createDefaultData(),
      ...localSlice(data),
      seats: createDefaultSeats(),
      allocations: [],
    });
  }, [data.tasks, data.notes, data.categories, data.version]);

  const refreshBookings = useCallback(async () => {
    if (!session || !isAdmin) {
      setData((prev) => ({
        ...prev,
        seats: createDefaultSeats(),
        allocations: [],
      }));
      setShowDetails({ screenNumber: '', showTime: '' });
      setLoading(false);
      return;
    }
    try {
      const [next, show] = await Promise.all([fetchBookingState(), fetchShowDetails()]);
      setData((prev) => ({ ...prev, seats: next.seats, allocations: next.allocations }));
      setShowDetails(show);
      setSyncError(null);
    } catch (e) {
      setSyncError(e instanceof Error ? e.message : 'Sync failed');
    } finally {
      setLoading(false);
    }
  }, [session, isAdmin]);

  useEffect(() => {
    void refreshBookings();
  }, [refreshBookings]);

  useEffect(() => {
    if (!session || !isAdmin) return;
    const channel = supabase
      .channel('king-fdfs-bookings')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'seats' }, () => {
        void refreshBookings();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'bookings' }, () => {
        void refreshBookings();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'show' }, () => {
        void refreshBookings();
      })
      .subscribe();
    return () => {
      void supabase.removeChannel(channel);
    };
  }, [session, isAdmin, refreshBookings]);

  const updateShowDetails = useCallback(
    async (input: ShowDetails) => {
      const res = await rpcUpdateShowDetails(input);
      if (res.ok) {
        setShowDetails({
          screenNumber: input.screenNumber.trim(),
          showTime: input.showTime.trim(),
        });
      }
      return res;
    },
    []
  );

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

  const allocateSeats = useCallback(async (input: AllocateInput) => {
    const res = await rpcAllocate(input);
    if (res.ok) await refreshBookings();
    return res;
  }, [refreshBookings]);

  const updateAllocation = useCallback(
    async (
      id: string,
      patch: Partial<Omit<Allocation, 'id' | 'createdAt'>> & { status?: SeatStatus }
    ) => {
      const res = await rpcUpdateBooking(id, patch);
      if (res.ok) await refreshBookings();
      return res;
    },
    [refreshBookings]
  );

  const markSold = useCallback(
    async (allocationId: string) => {
      const res = await rpcMarkSold(allocationId);
      if (res.ok) await refreshBookings();
      return res;
    },
    [refreshBookings]
  );

  const releaseAllocation = useCallback(
    async (allocationId: string) => {
      const res = await rpcCancel(allocationId);
      if (res.ok) await refreshBookings();
      return res;
    },
    [refreshBookings]
  );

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
      setData((prev) => ({
        ...prev,
        tasks: parsed.tasks ?? [],
        categories: parsed.categories?.length ? parsed.categories : prev.categories,
        notes: parsed.notes ?? [],
      }));
      return { ok: true };
    } catch {
      return { ok: false, error: 'Invalid JSON' };
    }
  }, []);

  const resetData = useCallback(() => {
    const fresh = createDefaultData();
    setData((prev) => ({
      ...prev,
      tasks: fresh.tasks,
      categories: fresh.categories,
      notes: fresh.notes,
    }));
  }, []);

  const value: AppContextValue = {
    data,
    loading,
    syncError,
    showDetails,
    seatStats,
    taskStats,
    refreshBookings,
    updateShowDetails,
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
