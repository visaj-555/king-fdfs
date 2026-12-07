import { useEffect, useState } from 'react';
import type { Priority, Task, TaskStatus } from '../types';

export interface TaskFormValues {
  name: string;
  category: string;
  description: string;
  assignedTo: string;
  priority: Priority;
  status: TaskStatus;
  dueDate: string;
  notes: string;
}

interface Props {
  open: boolean;
  initial?: Task | null;
  onClose: () => void;
  onSubmit: (values: TaskFormValues) => void;
}

const empty = (): TaskFormValues => ({
  name: '',
  category: 'General',
  description: '',
  assignedTo: '',
  priority: 'Medium',
  status: 'Todo',
  dueDate: '',
  notes: '',
});

export function TaskModal({ open, initial, onClose, onSubmit }: Props) {
  const [form, setForm] = useState<TaskFormValues>(empty());

  useEffect(() => {
    if (!open) return;
    if (initial) {
      setForm({
        name: initial.name,
        category: initial.category || 'General',
        description: initial.description ?? '',
        assignedTo: initial.assignedTo ?? '',
        priority: initial.priority,
        status: initial.status,
        dueDate: initial.dueDate ?? '',
        notes: initial.notes ?? '',
      });
    } else {
      setForm(empty());
    }
  }, [open, initial]);

  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="task-modal-title"
    >
      <div className="modal modal-sheet">
        <div className="modal-sheet-handle" aria-hidden />
        <div className="modal-header">
          <h3 id="task-modal-title">{initial ? 'Edit Task' : 'Add Task'}</h3>
          <button type="button" className="btn btn-ghost btn-sm" onClick={onClose} aria-label="Close">
            ×
          </button>
        </div>
        <form
          className="modal-form"
          onSubmit={(e) => {
            e.preventDefault();
            onSubmit({ ...form, category: form.category || 'General' });
          }}
        >
          <div className="modal-body grid">
            <div className="field">
              <label htmlFor="taskName">Task Name *</label>
              <input
                id="taskName"
                required
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              />
            </div>
            <div className="field">
              <label htmlFor="desc">Description</label>
              <textarea
                id="desc"
                value={form.description}
                onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              />
            </div>
            <div className="grid grid-2">
              <div className="field">
                <label htmlFor="assigned">Assigned To</label>
                <input
                  id="assigned"
                  value={form.assignedTo}
                  onChange={(e) => setForm((f) => ({ ...f, assignedTo: e.target.value }))}
                />
              </div>
              <div className="field">
                <label htmlFor="due">Due Date</label>
                <input
                  id="due"
                  type="date"
                  value={form.dueDate}
                  onChange={(e) => setForm((f) => ({ ...f, dueDate: e.target.value }))}
                />
              </div>
            </div>
            <div className="grid grid-2">
              <div className="field">
                <label htmlFor="priority">Priority</label>
                <select
                  id="priority"
                  value={form.priority}
                  onChange={(e) => setForm((f) => ({ ...f, priority: e.target.value as Priority }))}
                >
                  <option>Low</option>
                  <option>Medium</option>
                  <option>High</option>
                </select>
              </div>
              <div className="field">
                <label htmlFor="status">Status</label>
                <select
                  id="status"
                  value={form.status}
                  onChange={(e) => setForm((f) => ({ ...f, status: e.target.value as TaskStatus }))}
                >
                  <option>Todo</option>
                  <option>In Progress</option>
                  <option>Done</option>
                </select>
              </div>
            </div>
            <div className="field">
              <label htmlFor="taskNotes">Notes</label>
              <textarea
                id="taskNotes"
                value={form.notes}
                onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
              />
            </div>
          </div>
          <div className="modal-footer">
            <div className="actions modal-footer-primary">
              <button type="button" className="btn btn-ghost" onClick={onClose}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary">
                {initial ? 'Save' : 'Add Task'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
