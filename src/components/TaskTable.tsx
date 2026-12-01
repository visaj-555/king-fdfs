import { useMemo, useState } from 'react';
import type { Task, TaskStatus } from '../types';

interface Props {
  tasks: Task[];
  onEdit: (t: Task) => void;
  onDelete: (id: string) => void;
  onStatus: (id: string, status: TaskStatus) => void;
}

type SortKey = 'name' | 'priority' | 'status' | 'dueDate' | 'category';

const statusClass: Record<TaskStatus, string> = {
  Todo: 'badge-todo',
  'In Progress': 'badge-progress',
  Done: 'badge-done',
};

export function TaskTable({ tasks, onEdit, onDelete, onStatus }: Props) {
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('all');
  const [category, setCategory] = useState('all');
  const [sort, setSort] = useState<SortKey>('dueDate');
  const [asc, setAsc] = useState(true);

  const categories = useMemo(
    () => [...new Set(tasks.map((t) => t.category))].sort(),
    [tasks]
  );

  const rows = useMemo(() => {
    let list = [...tasks];
    if (q.trim()) {
      const s = q.toLowerCase();
      list = list.filter(
        (t) =>
          t.name.toLowerCase().includes(s) ||
          (t.assignedTo ?? '').toLowerCase().includes(s) ||
          (t.description ?? '').toLowerCase().includes(s) ||
          t.category.toLowerCase().includes(s)
      );
    }
    if (status !== 'all') list = list.filter((t) => t.status === status);
    if (category !== 'all') list = list.filter((t) => t.category === category);
    const prioRank = { High: 0, Medium: 1, Low: 2 };
    list.sort((a, b) => {
      let av: string | number = a[sort] ?? '';
      let bv: string | number = b[sort] ?? '';
      if (sort === 'priority') {
        av = prioRank[a.priority];
        bv = prioRank[b.priority];
      }
      if (av < bv) return asc ? -1 : 1;
      if (av > bv) return asc ? 1 : -1;
      return 0;
    });
    return list;
  }, [tasks, q, status, category, sort, asc]);

  return (
    <div>
      <div className="toolbar">
        <div className="field" style={{ flex: 1, minWidth: 160 }}>
          <label htmlFor="task-search">Search</label>
          <input
            id="task-search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Task, assignee…"
          />
        </div>
        <div className="field">
          <label htmlFor="task-status">Status</label>
          <select id="task-status" value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="all">All</option>
            <option>Todo</option>
            <option>In Progress</option>
            <option>Done</option>
          </select>
        </div>
        <div className="field">
          <label htmlFor="task-cat">Category</label>
          <select id="task-cat" value={category} onChange={(e) => setCategory(e.target.value)}>
            <option value="all">All</option>
            {categories.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor="task-sort">Sort</label>
          <select id="task-sort" value={sort} onChange={(e) => setSort(e.target.value as SortKey)}>
            <option value="dueDate">Due date</option>
            <option value="name">Name</option>
            <option value="priority">Priority</option>
            <option value="status">Status</option>
            <option value="category">Category</option>
          </select>
        </div>
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => setAsc((v) => !v)}>
          {asc ? 'Asc' : 'Desc'}
        </button>
      </div>

      {rows.length === 0 ? (
        <p className="empty">No tasks found.</p>
      ) : (
        <div className="table-wrap">
          <table className="data">
            <thead>
              <tr>
                <th>No.</th>
                <th>Task Name</th>
                <th>Category</th>
                <th>Description</th>
                <th>Assigned To</th>
                <th>Priority</th>
                <th>Status</th>
                <th>Due Date</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((t, i) => (
                <tr key={t.id}>
                  <td>{i + 1}</td>
                  <td>{t.name}</td>
                  <td>{t.category}</td>
                  <td>{t.description || '—'}</td>
                  <td>{t.assignedTo || '—'}</td>
                  <td>{t.priority}</td>
                  <td>
                    <select
                      aria-label={`Status for ${t.name}`}
                      value={t.status}
                      className={`badge ${statusClass[t.status]}`}
                      style={{ border: 'none', minHeight: 36, cursor: 'pointer' }}
                      onChange={(e) => onStatus(t.id, e.target.value as TaskStatus)}
                    >
                      <option>Todo</option>
                      <option>In Progress</option>
                      <option>Done</option>
                    </select>
                  </td>
                  <td>{t.dueDate || '—'}</td>
                  <td>
                    <div className="actions">
                      <button type="button" className="btn btn-ghost btn-sm" onClick={() => onEdit(t)}>
                        Edit
                      </button>
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        onClick={() => onDelete(t.id)}
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
