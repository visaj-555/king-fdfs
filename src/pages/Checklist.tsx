import { FileDown, FileSpreadsheet, Plus } from 'lucide-react';
import { useState } from 'react';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { StatCard } from '../components/StatCard';
import { TaskModal, type TaskFormValues } from '../components/TaskModal';
import { TaskTable } from '../components/TaskTable';
import { useToast } from '../components/Toast';
import { useApp } from '../context/AppContext';
import type { Task, TaskStatus } from '../types';
import { exportChecklistExcel, exportChecklistPdf } from '../utils/export';

export function Checklist() {
  const { data, taskStats, addTask, updateTask, deleteTask } = useApp();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Task | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = (values: TaskFormValues) => {
    setBusy(true);
    void (async () => {
      const res = editing
        ? await updateTask(editing.id, values)
        : await addTask(values);
      setBusy(false);
      if (!res.ok) {
        toast(res.error ?? 'Could not save task');
        return;
      }
      toast(editing ? 'Task updated' : 'Task added');
      setOpen(false);
      setEditing(null);
    })();
  };

  return (
    <div className="grid" style={{ gap: '1.25rem' }}>
      <div className="grid grid-5" style={{ display: 'grid', gap: '1rem' }}>
        <StatCard label="Total" value={taskStats.total} />
        <StatCard label="Todo" value={taskStats.todo} />
        <StatCard label="In Progress" value={taskStats.inProgress} />
        <StatCard label="Done" value={taskStats.done} />
        <StatCard label="Completion" value={`${taskStats.completion}%`} />
      </div>
      <div className="card">
        <div className="stat-label">Completion</div>
        <div className="progress">
          <span style={{ width: `${taskStats.completion}%` }} />
        </div>
      </div>

      <div className="card">
        <div className="toolbar" style={{ justifyContent: 'space-between' }}>
          <h3 className="section-title" style={{ margin: 0 }}>
            Tasks
          </h3>
          <div className="actions">
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => void exportChecklistPdf(data.tasks)}
            >
              <FileDown size={16} /> PDF
            </button>
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => exportChecklistExcel(data.tasks)}
            >
              <FileSpreadsheet size={16} /> Excel
            </button>
            <button
              type="button"
              className="btn btn-primary"
              disabled={busy}
              onClick={() => {
                setEditing(null);
                setOpen(true);
              }}
            >
              <Plus size={16} /> Add Task
            </button>
          </div>
        </div>

        <TaskTable
          tasks={data.tasks}
          onEdit={(t) => {
            setEditing(t);
            setOpen(true);
          }}
          onDelete={(id) => setConfirmId(id)}
          onStatus={(id, status: TaskStatus) => {
            void updateTask(id, { status }).then((res) => {
              if (!res.ok) {
                toast(res.error ?? 'Could not update status');
                return;
              }
              toast('Status updated');
            });
          }}
        />
      </div>

      <TaskModal
        open={open}
        initial={editing}
        onClose={() => {
          if (busy) return;
          setOpen(false);
          setEditing(null);
        }}
        onSubmit={submit}
      />

      <ConfirmDialog
        open={!!confirmId}
        title="Delete task?"
        message="This cannot be undone."
        confirmLabel="Delete"
        onCancel={() => setConfirmId(null)}
        onConfirm={() => {
          if (!confirmId) return;
          const id = confirmId;
          setConfirmId(null);
          void deleteTask(id).then((res) => {
            if (!res.ok) {
              toast(res.error ?? 'Could not delete task');
              return;
            }
            toast('Task deleted');
          });
        }}
      />
    </div>
  );
}
