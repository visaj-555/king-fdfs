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
  categories: string[];
  initial?: Task | null;
  onClose: () => void;
  onSubmit: (values: TaskFormValues) => void;
  onAddCategory: (name: string) => void;
}

const empty = (): TaskFormValues => ({
  name: '',
  category: 'Miscellaneous',
  description: '',
  assignedTo: '',
  priority: 'Medium',
  status: 'Todo',
  dueDate: '',
  notes: '',
});

export function TaskModal({
  open,
  categories,
  initial,
  onClose,
  onSubmit,
  onAddCategory,
}: Props) {
  const [form, setForm] = useState<TaskFormValues>(empty());
  const [customCat, setCustomCat] = useState('');

  useEffect(() => {
    if (!open) return;
    if (initial) {
      setForm({
        name: initial.name,
        category: initial.category,
        description: initial.description ?? '',
        assignedTo: initial.assignedTo ?? '',
        priority: initial.priority,
        status: initial.status,
        dueDate: initial.dueDate ?? '',
        notes: initial.notes ?? '',
      });
    } else {
      setForm({ ...empty(), category: categories[0] ?? 'Miscellaneous' });
    }
  }, [open, initial, categories]);

  if (!open) return null;

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true">
      <div className="modal">
        <div className="modal-header">
          <h3>{initial ? 'Edit Task' : 'Add Task'}</h3>
          <button type="button" className="btn btn-ghost btn-sm" onClick={onClose} aria-label="Close">
            ×
          </button>
        </div>
        <form
          className="grid"
          onSubmit={(e) => {
            e.preventDefault();
            onSubmit(form);
          }}
        >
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
            <label htmlFor="category">Category</label>
            <select
              id="category"
              value={form.category}
              onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
            >
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div className="toolbar" style={{ marginBottom: 0 }}>
            <div className="field" style={{ flex: 1 }}>
              <label htmlFor="customCat">Custom category</label>
              <input
                id="customCat"
                value={customCat}
                onChange={(e) => setCustomCat(e.target.value)}
                placeholder="Add new category"
              />
            </div>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => {
                if (!customCat.trim()) return;
                onAddCategory(customCat);
                setForm((f) => ({ ...f, category: customCat.trim() }));
                setCustomCat('');
              }}
            >
              Add
            </button>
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
          <div className="actions" style={{ justifyContent: 'flex-end' }}>
            <button type="button" className="btn btn-ghost" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary">
              {initial ? 'Save' : 'Add Task'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
