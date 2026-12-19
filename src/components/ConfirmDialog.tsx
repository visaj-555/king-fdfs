import { createPortal } from 'react-dom';

interface Props {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = 'Confirm',
  onConfirm,
  onCancel,
}: Props) {
  if (!open) return null;
  return createPortal(
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="confirm-title">
      <div className="modal modal-confirm">
        <div className="modal-sheet-handle" aria-hidden />
        <div className="modal-header">
          <h3 id="confirm-title">{title}</h3>
          <button type="button" className="btn btn-ghost btn-sm" onClick={onCancel} aria-label="Close">
            ×
          </button>
        </div>
        <p className="modal-message">{message}</p>
        <div className="actions modal-footer-primary">
          <button type="button" className="btn btn-ghost" onClick={onCancel}>
            Cancel
          </button>
          <button type="button" className="btn btn-danger" onClick={onConfirm}>
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
