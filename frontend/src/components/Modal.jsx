import React from 'react';
import LoadingSpinner from './LoadingSpinner';

/**
 * Modal — generic confirmation/content modal.
 * @param {{
 *   isOpen: boolean,
 *   title: string,
 *   children: React.ReactNode,
 *   onConfirm?: () => void,
 *   onCancel: () => void,
 *   confirmLabel?: string,
 *   cancelLabel?: string,
 *   confirmVariant?: string,
 *   loading?: boolean
 * }} props
 */
export default function Modal({
  isOpen,
  title,
  children,
  onConfirm,
  onCancel,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  confirmVariant = 'btn-primary',
  loading = false,
}) {
  if (!isOpen) return null;

  return (
    <div className="modal-overlay" onClick={onCancel}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3 className="modal-title">{title}</h3>
          <button className="btn-icon" onClick={onCancel} aria-label="Close">×</button>
        </div>
        <div className="modal-body">{children}</div>
        {onConfirm && (
          <div className="modal-footer">
            <button className="btn btn-secondary" onClick={onCancel} disabled={loading}>
              {cancelLabel}
            </button>
            <button className={`btn ${confirmVariant}`} onClick={onConfirm} disabled={loading}>
              {loading ? <LoadingSpinner size="sm" /> : confirmLabel}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
