import type { Note, Priority, Task, TaskStatus } from '../types';
import { supabase } from './supabase';

function errMessage(error: { message?: string } | null) {
  return error?.message ?? 'Request failed';
}

type TaskRow = {
  id: string;
  name: string;
  category: string | null;
  description: string | null;
  assigned_to: string | null;
  priority: string;
  status: string;
  due_date: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
};

type NoteRow = {
  id: string;
  title: string;
  content: string | null;
  created_at: string;
  updated_at: string;
};

function mapTask(row: TaskRow): Task {
  return {
    id: row.id,
    name: row.name,
    category: row.category ?? '',
    description: row.description ?? undefined,
    assignedTo: row.assigned_to ?? undefined,
    priority: row.priority as Priority,
    status: row.status as TaskStatus,
    dueDate: row.due_date ?? undefined,
    notes: row.notes ?? undefined,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapNote(row: NoteRow): Note {
  return {
    id: row.id,
    title: row.title,
    content: row.content ?? '',
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export async function fetchChecklistState(): Promise<{ tasks: Task[]; notes: Note[] }> {
  const [tasksRes, notesRes] = await Promise.all([
    supabase.from('event_tasks').select('*').order('updated_at', { ascending: false }),
    supabase.from('event_notes').select('*').order('updated_at', { ascending: false }),
  ]);
  if (tasksRes.error) throw new Error(errMessage(tasksRes.error));
  if (notesRes.error) throw new Error(errMessage(notesRes.error));
  return {
    tasks: ((tasksRes.data ?? []) as TaskRow[]).map(mapTask),
    notes: ((notesRes.data ?? []) as NoteRow[]).map(mapNote),
  };
}

export type TaskInput = Omit<Task, 'id' | 'createdAt' | 'updatedAt'>;

export async function insertTask(input: TaskInput) {
  const { data, error } = await supabase
    .from('event_tasks')
    .insert({
      name: input.name.trim(),
      category: input.category?.trim() ?? '',
      description: input.description?.trim() || null,
      assigned_to: input.assignedTo?.trim() || null,
      priority: input.priority,
      status: input.status,
      due_date: input.dueDate?.trim() || null,
      notes: input.notes?.trim() || null,
    })
    .select('*')
    .single();
  if (error) return { ok: false as const, error: errMessage(error) };
  return { ok: true as const, task: mapTask(data as TaskRow) };
}

export async function patchTask(id: string, patch: Partial<Task>) {
  const payload: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (patch.name !== undefined) payload.name = patch.name.trim();
  if (patch.category !== undefined) payload.category = patch.category.trim();
  if (patch.description !== undefined) payload.description = patch.description.trim() || null;
  if (patch.assignedTo !== undefined) payload.assigned_to = patch.assignedTo.trim() || null;
  if (patch.priority !== undefined) payload.priority = patch.priority;
  if (patch.status !== undefined) payload.status = patch.status;
  if (patch.dueDate !== undefined) payload.due_date = patch.dueDate.trim() || null;
  if (patch.notes !== undefined) payload.notes = patch.notes.trim() || null;

  const { data, error } = await supabase
    .from('event_tasks')
    .update(payload)
    .eq('id', id)
    .select('*')
    .single();
  if (error) return { ok: false as const, error: errMessage(error) };
  return { ok: true as const, task: mapTask(data as TaskRow) };
}

export async function removeTask(id: string) {
  const { error } = await supabase.from('event_tasks').delete().eq('id', id);
  if (error) return { ok: false as const, error: errMessage(error) };
  return { ok: true as const };
}

export async function insertNote(title: string, content: string) {
  const { data, error } = await supabase
    .from('event_notes')
    .insert({
      title: title.trim(),
      content: content.trim(),
    })
    .select('*')
    .single();
  if (error) return { ok: false as const, error: errMessage(error) };
  return { ok: true as const, note: mapNote(data as NoteRow) };
}

export async function patchNote(id: string, title: string, content: string) {
  const { data, error } = await supabase
    .from('event_notes')
    .update({
      title: title.trim(),
      content: content.trim(),
      updated_at: new Date().toISOString(),
    })
    .eq('id', id)
    .select('*')
    .single();
  if (error) return { ok: false as const, error: errMessage(error) };
  return { ok: true as const, note: mapNote(data as NoteRow) };
}

export async function removeNote(id: string) {
  const { error } = await supabase.from('event_notes').delete().eq('id', id);
  if (error) return { ok: false as const, error: errMessage(error) };
  return { ok: true as const };
}
