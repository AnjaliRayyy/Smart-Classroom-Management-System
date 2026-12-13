import React, { useState } from 'react';
import { ToastContainer as ReactToastifyContainer, toast as rtToast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import { CheckCircle2, XCircle, AlertTriangle, Info, X } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

const ICONS = {
  success: <CheckCircle2 size={18} strokeWidth={2} />,
  danger: <XCircle size={18} strokeWidth={2} />,
  warning: <AlertTriangle size={18} strokeWidth={2} />,
  info: <Info size={18} strokeWidth={2} />,
};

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
      <span style={{ display: 'inline-flex', alignItems: 'center' }}>{ICONS[type]}</span>
      <span style={{ flex: 1 }}>{message}</span>
      <button
        className="alert-dismiss"
        onClick={handleDismiss}
        aria-label="Dismiss"
        style={{ display: 'inline-flex', alignItems: 'center' }}
      >
        <X size={16} />
      </button>
    </div>
  );
}

/**
 * ToastContainer — place once at app root to render react-toastify toasts.
 */
export function ToastContainer() {
  const { theme } = useTheme();
  return (
    <ReactToastifyContainer
      position="top-right"
      autoClose={3500}
      hideProgressBar={false}
      newestOnTop
      closeOnClick
      pauseOnHover
      theme={theme === 'dark' ? 'dark' : 'light'}
    />
  );
}

/**
 * Show a toast notification via react-toastify.
 * @param {string} message
 * @param {'success'|'danger'|'warning'|'info'} type
 */
export function toast(message, type = 'info') {
  if (type === 'success') return rtToast.success(message);
  if (type === 'danger') return rtToast.error(message);
  if (type === 'warning') return rtToast.warning(message);
  return rtToast.info(message);
}
