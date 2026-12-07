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
import {
  fetchChecklistState,
  insertNote,
  insertTask,
  patchNote,
  patchTask,
  removeNote,
  removeTask,
} from '../lib/checklist';
import { supabase } from '../lib/supabase';
import type {
  Allocation,
  AppData,
  CelebrationPackage,
  PaymentStatus,
  SeatStatus,
  Task,
} from '../types';
import {
  createDefaultData,
  createDefaultSeats,
  loadData,
  saveData,
  validateAppData,
} from '../utils/storage';
import { useAuth } from './AuthContext';

interface AllocateInput {
  personName: string;
  contact?: string;
  seatIds: string[];
  allocationDate: string;
  paymentStatus: PaymentStatus;
  celebrationPackage?: CelebrationPackage;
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
  addTask: (task: Omit<Task, 'id' | 'createdAt' | 'updatedAt'>) => AsyncResult;
  updateTask: (id: string, patch: Partial<Task>) => AsyncResult;
  deleteTask: (id: string) => AsyncResult;
  addCategory: (name: string) => void;
  addNote: (title: string, content: string) => AsyncResult;
  updateNote: (id: string, title: string, content: string) => AsyncResult;
  deleteNote: (id: string) => AsyncResult;
  exportJson: () => string;
  importJson: (json: string) => { ok: boolean; error?: string };
  resetData: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

function localCategories(data: AppData): Pick<AppData, 'categories' | 'version'> {
  return {
    version: data.version,
    categories: data.categories,
  };
}

export function AppProvider({ children }: { children: ReactNode }) {
  const { session, isAdmin } = useAuth();
  const local = useMemo(() => loadData(), []);
  const [data, setData] = useState<AppData>(() => ({
    ...createDefaultData(),
    categories: local.categories?.length
      ? local.categories
      : createDefaultData().categories,
    seats: createDefaultSeats(),
    allocations: [],
    tasks: [],
    notes: [],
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
      ...localCategories(data),
      seats: createDefaultSeats(),
      allocations: [],
      tasks: [],
      notes: [],
    });
  }, [data.categories, data.version]);

  const refreshBookings = useCallback(async () => {
    if (!session || !isAdmin) {
      setData((prev) => ({
        ...prev,
        seats: createDefaultSeats(),
        allocations: [],
        tasks: [],
        notes: [],
      }));
      setShowDetails({ screenNumber: '', showTime: '' });
      setLoading(false);
      return;
    }
    try {
      const [next, show, checklist] = await Promise.all([
        fetchBookingState(),
        fetchShowDetails(),
        fetchChecklistState(),
      ]);
      setData((prev) => ({
        ...prev,
        seats: next.seats,
        allocations: next.allocations,
        tasks: checklist.tasks,
        notes: checklist.notes,
      }));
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
      .channel('king-fdfs-sync')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'seats' }, () => {
        void refreshBookings();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'bookings' }, () => {
        void refreshBookings();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'show' }, () => {
        void refreshBookings();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'event_tasks' }, () => {
        void refreshBookings();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'event_notes' }, () => {
        void refreshBookings();
      })
      .subscribe();
    return () => {
      void supabase.removeChannel(channel);
    };
  }, [session, isAdmin, refreshBookings]);

  const updateShowDetails = useCallback(async (input: ShowDetails) => {
    const res = await rpcUpdateShowDetails(input);
    if (res.ok) {
      setShowDetails({
        screenNumber: input.screenNumber.trim(),
        showTime: input.showTime.trim(),
      });
    }
    return res;
  }, []);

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

  const allocateSeats = useCallback(
    async (input: AllocateInput) => {
      const res = await rpcAllocate(input);
      if (res.ok) await refreshBookings();
      return res;
    },
    [refreshBookings]
  );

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

  const addTask = useCallback(
    async (task: Omit<Task, 'id' | 'createdAt' | 'updatedAt'>) => {
      const res = await insertTask(task);
      if (res.ok) await refreshBookings();
      return res;
    },
    [refreshBookings]
  );

  const updateTask = useCallback(
    async (id: string, patch: Partial<Task>) => {
      const res = await patchTask(id, patch);
      if (res.ok) await refreshBookings();
      return res;
    },
    [refreshBookings]
  );

  const deleteTask = useCallback(
    async (id: string) => {
      const res = await removeTask(id);
      if (res.ok) await refreshBookings();
      return res;
    },
    [refreshBookings]
  );

  const addCategory = useCallback((name: string) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    setData((prev) =>
      prev.categories.includes(trimmed)
        ? prev
        : { ...prev, categories: [...prev.categories, trimmed] }
    );
  }, []);

  const addNote = useCallback(
    async (title: string, content: string) => {
      const res = await insertNote(title, content);
      if (res.ok) await refreshBookings();
      return res;
    },
    [refreshBookings]
  );

  const updateNote = useCallback(
    async (id: string, title: string, content: string) => {
      const res = await patchNote(id, title, content);
      if (res.ok) await refreshBookings();
      return res;
    },
    [refreshBookings]
  );

  const deleteNote = useCallback(
    async (id: string) => {
      const res = await removeNote(id);
      if (res.ok) await refreshBookings();
      return res;
    },
    [refreshBookings]
  );

  const exportJson = useCallback(() => JSON.stringify(data, null, 2), [data]);

  const importJson = useCallback((json: string) => {
    try {
      const parsed = JSON.parse(json) as AppData;
      if (!validateAppData(parsed)) return { ok: false, error: 'Invalid data format' };
      setData((prev) => ({
        ...prev,
        categories: parsed.categories?.length ? parsed.categories : prev.categories,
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
      categories: fresh.categories,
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
