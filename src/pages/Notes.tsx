import { useState } from 'react';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { useToast } from '../components/Toast';
import { useApp } from '../context/AppContext';
import type { Note } from '../types';

export function Notes() {
  const { data, addNote, updateNote, deleteNote } = useApp();
  const { toast } = useToast();
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [editing, setEditing] = useState<Note | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const reset = () => {
    setTitle('');
    setContent('');
    setEditing(null);
  };

  const save = () => {
    if (!title.trim()) {
      toast('Title is required');
      return;
    }
    setBusy(true);
    void (async () => {
      const res = editing
        ? await updateNote(editing.id, title, content)
        : await addNote(title, content);
      setBusy(false);
      if (!res.ok) {
        toast(res.error ?? 'Could not save note');
        return;
      }
      toast(editing ? 'Note updated' : 'Note added');
      reset();
    })();
  };

  return (
    <div className="grid grid-2">
      <div className="card">
        <h3 className="section-title" style={{ marginTop: 0 }}>
          {editing ? 'Edit note' : 'Add note'}
        </h3>
        <div className="grid">
          <div className="field">
            <label htmlFor="noteTitle">Title</label>
            <input
              id="noteTitle"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Note title"
            />
          </div>
          <div className="field">
            <label htmlFor="noteContent">Content</label>
            <textarea
              id="noteContent"
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Write your note…"
            />
          </div>
          <div className="actions">
            {editing ? (
              <button type="button" className="btn btn-ghost" disabled={busy} onClick={reset}>
                Cancel
              </button>
            ) : null}
            <button type="button" className="btn btn-primary" disabled={busy} onClick={save}>
              {busy ? 'Saving…' : editing ? 'Save' : 'Add Note'}
            </button>
          </div>
        </div>
      </div>

      <div className="grid">
        {data.notes.length === 0 ? (
          <p className="empty">No general notes yet.</p>
        ) : (
          data.notes.map((n) => (
            <article key={n.id} className="note-card">
              <h4>{n.title}</h4>
              <p style={{ margin: 0, whiteSpace: 'pre-wrap' }}>{n.content}</p>
              <div className="note-meta">
                Created {new Date(n.createdAt).toLocaleString()} · Updated{' '}
                {new Date(n.updatedAt).toLocaleString()}
              </div>
              <div className="actions" style={{ marginTop: 12 }}>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => {
                    setEditing(n);
                    setTitle(n.title);
                    setContent(n.content);
                  }}
                >
                  Edit
                </button>
                <button
                  type="button"
                  className="btn btn-danger btn-sm"
                  onClick={() => setConfirmId(n.id)}
                >
                  Delete
                </button>
              </div>
            </article>
          ))
        )}
      </div>

      <ConfirmDialog
        open={!!confirmId}
        title="Delete note?"
        message="This cannot be undone."
        confirmLabel="Delete"
        onCancel={() => setConfirmId(null)}
        onConfirm={() => {
          if (!confirmId) return;
          const id = confirmId;
          setConfirmId(null);
          void deleteNote(id).then((res) => {
            if (!res.ok) {
              toast(res.error ?? 'Could not delete note');
              return;
            }
            toast('Note deleted');
          });
        }}
      />
    </div>
  );
}
