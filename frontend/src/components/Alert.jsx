import React, { useState } from 'react';

const ICONS = { success: '✅', danger: '❌', warning: '⚠️', info: 'ℹ️' };

/**
 * Alert — dismissable inline alert.
 * @param {{ type?: 'success'|'danger'|'warning'|'info', message: string, onDismiss?: () => void }} props
 */
export default function Alert({ type = 'info', message, onDismiss }) {
  const [dismissed, setDismissed] = useState(false);
  if (!message || dismissed) return null;

  const handleDismiss = () => {
    setDismissed(true);
    onDismiss?.();
  };

  return (
    <div className={`alert alert-${type}`} role="alert">
      <span>{ICONS[type]}</span>
      <span style={{ flex: 1 }}>{message}</span>
      <button className="alert-dismiss" onClick={handleDismiss} aria-label="Dismiss">×</button>
    </div>
  );
}

/* ===== Toast system ===== */
let _setToasts = null;
let _id = 0;

/**
 * ToastContainer — place once at app root to render toasts.
 */
export function ToastContainer() {
  const [toasts, setToasts] = useState([]);
  _setToasts = setToasts;

  const remove = (id) => setToasts((t) => t.filter((x) => x.id !== id));

  return (
    <div className="toast-container">
      {toasts.map((t) => (
        <div key={t.id} className={`toast alert-${t.type}`}>
          <span>{ICONS[t.type]}</span>
          <span style={{ flex: 1 }}>{t.message}</span>
          <button className="alert-dismiss" onClick={() => remove(t.id)}>×</button>
        </div>
      ))}
    </div>
  );
}

/**
 * Show a toast notification.
 * @param {string} message
 * @param {'success'|'danger'|'warning'|'info'} type
 * @param {number} duration ms
 */
export function toast(message, type = 'info', duration = 3500) {
  if (!_setToasts) return;
  const id = ++_id;
  _setToasts((t) => [...t, { id, message, type }]);
  setTimeout(() => {
    _setToasts((t) => t.filter((x) => x.id !== id));
  }, duration);
}
