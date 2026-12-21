export type SeatStatus = 'available' | 'allocated' | 'sold';
export type PaymentStatus = 'Pending' | 'Paid' | 'Not Applicable';
export type TaskStatus = 'Todo' | 'In Progress' | 'Done';
export type Priority = 'Low' | 'Medium' | 'High';
/** '' = no package; stored as bookings.celebration_package */
export type CelebrationPackage = '' | '400' | '600';

export interface SeatDef {
  id: string;
  row: string;
  number: string;
  section: 'left' | 'center' | 'right';
  bestseller?: boolean;
}

export interface SeatState {
  status: SeatStatus;
  allocationId?: string;
}

export interface Allocation {
  id: string;
  personName: string;
  contact?: string;
  seatIds: string[];
  allocationDate: string;
  paymentStatus: PaymentStatus;
  celebrationPackage: CelebrationPackage;
  screenNumber?: string;
  showTime?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Task {
  id: string;
  name: string;
  category: string;
  description?: string;
  assignedTo?: string;
  priority: Priority;
  status: TaskStatus;
  dueDate?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Note {
  id: string;
  title: string;
  content: string;
  createdAt: string;
  updatedAt: string;
}

export interface GuestRegistration {
  id: string;
  timestamp: string;
  name: string;
  seats: number;
  phone: string;
  notes: string;
}

export interface GuestSheetState {
  fileName: string;
  uploadedAt: string;
  guests: GuestRegistration[];
}

export interface AppData {
  version: number;
  seats: Record<string, SeatState>;
  allocations: Allocation[];
  tasks: Task[];
  categories: string[];
  notes: Note[];
}
