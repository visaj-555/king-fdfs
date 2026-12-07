import { useMemo, useState } from 'react';
import type { Priority, Task, TaskStatus } from '../types';

interface Props {
  tasks: Task[];
  onEdit: (t: Task) => void;
  onDelete: (id: string) => void;
  onStatus: (id: string, status: TaskStatus) => void;
}

type SortKey = 'name' | 'priority' | 'status' | 'dueDate';

const statusClass: Record<TaskStatus, string> = {
  Todo: 'badge-todo',
  'In Progress': 'badge-progress',
  Done: 'badge-done',
};

export function TaskTable({ tasks, onEdit, onDelete, onStatus }: Props) {
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('all');
  const [priority, setPriority] = useState<'all' | Priority>('all');
  const [sort, setSort] = useState<SortKey>('dueDate');
  const [asc, setAsc] = useState(true);

  const rows = useMemo(() => {
    let list = [...tasks];
    if (q.trim()) {
      const s = q.toLowerCase();
      list = list.filter(
        (t) =>
          t.name.toLowerCase().includes(s) ||
          (t.assignedTo ?? '').toLowerCase().includes(s) ||
          (t.description ?? '').toLowerCase().includes(s)
      );
    }
    if (status !== 'all') list = list.filter((t) => t.status === status);
    if (priority !== 'all') list = list.filter((t) => t.priority === priority);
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
  }, [tasks, q, status, priority, sort, asc]);

  const filters = (
    <div className="toolbar filter-bar">
      <div className="field filter-grow">
        <label htmlFor="task-search">Search</label>
        <input
          id="task-search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Task, assignee…"
          inputMode="search"
          autoComplete="off"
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
        <label htmlFor="task-priority">Priority</label>
        <select
          id="task-priority"
          value={priority}
          onChange={(e) => setPriority(e.target.value as 'all' | Priority)}
        >
          <option value="all">All</option>
          <option value="High">High</option>
          <option value="Medium">Medium</option>
          <option value="Low">Low</option>
        </select>
      </div>
      <div className="field">
        <label htmlFor="task-sort">Sort</label>
        <select id="task-sort" value={sort} onChange={(e) => setSort(e.target.value as SortKey)}>
          <option value="dueDate">Due date</option>
          <option value="name">Name</option>
          <option value="priority">Priority</option>
          <option value="status">Status</option>
        </select>
      </div>
      <button type="button" className="btn btn-ghost btn-sm" onClick={() => setAsc((v) => !v)}>
        {asc ? 'Asc' : 'Desc'}
      </button>
    </div>
  );

  if (rows.length === 0) {
    return (
      <div>
        {filters}
        <p className="empty">No tasks found.</p>
      </div>
    );
  }

  const statusSelect = (t: Task) => (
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
  );

  return (
    <div>
      {filters}

      <div className="data-cards mobile-only" aria-label="Tasks">
        {rows.map((t, i) => (
          <article key={t.id} className="data-card">
            <div className="data-card-head">
              <div className="data-card-title">
                <p className="data-card-index">#{i + 1}</p>
                <h4>{t.name}</h4>
                {t.description ? <p className="data-card-sub">{t.description}</p> : null}
              </div>
              {statusSelect(t)}
            </div>
            <dl className="data-card-meta">
              <div>
                <dt>Assigned</dt>
                <dd>{t.assignedTo || '—'}</dd>
              </div>
              <div>
                <dt>Priority</dt>
                <dd>{t.priority}</dd>
              </div>
              <div>
                <dt>Due</dt>
                <dd>{t.dueDate || '—'}</dd>
              </div>
            </dl>
            <div className="actions data-card-actions">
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
          </article>
        ))}
      </div>

      <div className="table-wrap desktop-only">
        <table className="data">
          <thead>
            <tr>
              <th>No.</th>
              <th>Task Name</th>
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
                <td>{t.description || '—'}</td>
                <td>{t.assignedTo || '—'}</td>
                <td>{t.priority}</td>
                <td>{statusSelect(t)}</td>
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
    </div>
  );
}
