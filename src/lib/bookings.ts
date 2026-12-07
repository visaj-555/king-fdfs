import type {
  Allocation,
  CelebrationPackage,
  PaymentStatus,
  SeatState,
  SeatStatus,
} from '../types';
import { flagsFromPackage, packageFromFlags } from '../utils/packages';
import { createDefaultSeats } from '../utils/storage';
import { supabase } from './supabase';

function errMessage(error: { message?: string } | null) {
  return error?.message ?? 'Request failed';
}

export interface ShowDetails {
  screenNumber: string;
  showTime: string;
}

export async function fetchShowDetails(): Promise<ShowDetails> {
  const { data, error } = await supabase
    .from('show')
    .select('screen_number, show_time')
    .limit(1)
    .maybeSingle();
  if (error) throw new Error(errMessage(error));
  return {
    screenNumber: (data?.screen_number as string | null) ?? '',
    showTime: (data?.show_time as string | null) ?? '',
  };
}

export async function rpcUpdateShowDetails(input: {
  screenNumber: string;
  showTime: string;
}) {
  const { error } = await supabase.rpc('update_show_details', {
    p_screen_number: input.screenNumber,
    p_show_time: input.showTime,
  });
  if (error) return { ok: false as const, error: errMessage(error) };
  return { ok: true as const };
}

export function mapBooking(row: Record<string, unknown>, seatIds: string[]): Allocation {
  return {
    id: String(row.id),
    personName: String(row.person_name ?? ''),
    contact: (row.contact as string | null) ?? undefined,
    seatIds,
    allocationDate: String(row.allocation_date ?? '').slice(0, 10),
    paymentStatus: (row.payment_status as PaymentStatus) ?? 'Pending',
    celebrationPackage: packageFromFlags(
      Boolean(row.beverages),
      Boolean(row.merchandise),
    ),
    screenNumber: (row.screen_number as string | null) ?? undefined,
    showTime: (row.show_time as string | null) ?? undefined,
    notes: (row.notes as string | null) ?? undefined,
    createdAt: String(row.created_at ?? ''),
    updatedAt: String(row.updated_at ?? ''),
  };
}

export async function fetchBookingState(): Promise<{
  seats: Record<string, SeatState>;
  allocations: Allocation[];
}> {
  const seats = createDefaultSeats();
  const [seatRes, bookingRes] = await Promise.all([
    supabase.from('seats').select('id,status,booking_id'),
    supabase.from('bookings').select('*').is('cancelled_at', null).order('created_at', { ascending: false }),
  ]);

  if (seatRes.error) throw new Error(errMessage(seatRes.error));
  if (bookingRes.error) throw new Error(errMessage(bookingRes.error));

  const seatsByBooking = new Map<string, string[]>();
  const seatRows = (seatRes.data ?? []) as {
    id: string;
    status: SeatStatus;
    booking_id: string | null;
  }[];
  for (const row of seatRows) {
    if (!seats[row.id]) continue;
    seats[row.id] = {
      status: row.status,
      allocationId: row.booking_id ?? undefined,
    };
    if (row.booking_id) {
      const list = seatsByBooking.get(row.booking_id) ?? [];
      list.push(row.id);
      seatsByBooking.set(row.booking_id, list);
    }
  }

  const bookingRows = (bookingRes.data ?? []) as Record<string, unknown>[];
  const allocations = bookingRows.map((row) =>
    mapBooking(row, seatsByBooking.get(String(row.id)) ?? [])
  );

  return { seats, allocations };
}

export async function rpcAllocate(input: {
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
}) {
  const flags = flagsFromPackage(input.celebrationPackage ?? '');
  const { data, error } = await supabase.rpc('allocate_seats', {
    p_person_name: input.personName,
    p_seat_ids: input.seatIds,
    p_contact: input.contact ?? null,
    p_allocation_date: input.allocationDate,
    p_payment_status: input.paymentStatus,
    p_beverages: flags.beverages,
    p_merchandise: flags.merchandise,
    p_screen_number: input.screenNumber ?? null,
    p_show_time: input.showTime ?? null,
    p_notes: input.notes ?? null,
    p_status: input.status === 'sold' ? 'sold' : 'allocated',
  });
  if (error) return { ok: false as const, error: errMessage(error) };
  return { ok: true as const, id: data as string };
}

export async function rpcUpdateBooking(
  id: string,
  patch: Partial<Omit<Allocation, 'id' | 'createdAt'>> & { status?: SeatStatus }
) {
  const flags =
    patch.celebrationPackage === undefined
      ? null
      : flagsFromPackage(patch.celebrationPackage);
  const { error } = await supabase.rpc('update_booking', {
    p_booking_id: id,
    p_person_name: patch.personName ?? null,
    p_seat_ids: patch.seatIds ?? null,
    p_contact: patch.contact === undefined ? null : patch.contact ?? '',
    p_allocation_date: patch.allocationDate ?? null,
    p_payment_status: patch.paymentStatus ?? null,
    p_beverages: flags?.beverages ?? null,
    p_merchandise: flags?.merchandise ?? null,
    p_screen_number: patch.screenNumber === undefined ? null : patch.screenNumber ?? '',
    p_show_time: patch.showTime === undefined ? null : patch.showTime ?? '',
    p_notes: patch.notes === undefined ? null : patch.notes ?? '',
    p_status: patch.status ?? null,
  });
  if (error) return { ok: false as const, error: errMessage(error) };
  return { ok: true as const };
}

export async function rpcMarkSold(id: string) {
  const { error } = await supabase.rpc('mark_booking_sold', { p_booking_id: id });
  if (error) return { ok: false as const, error: errMessage(error) };
  return { ok: true as const };
}

export async function rpcCancel(id: string) {
  const { error } = await supabase.rpc('cancel_booking', { p_booking_id: id });
  if (error) return { ok: false as const, error: errMessage(error) };
  return { ok: true as const };
}
