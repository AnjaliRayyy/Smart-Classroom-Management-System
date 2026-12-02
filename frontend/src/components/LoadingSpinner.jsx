import React from 'react';

/**
 * LoadingSpinner
 * @param {{ size?: 'sm' | 'md', message?: string, fullPage?: boolean }} props
 */
export default function LoadingSpinner({ size = 'md', message, fullPage = false }) {
  const spinner = (
    <div className="spinner-wrapper" style={fullPage ? { minHeight: '100vh' } : {}}>
      <div style={{ textAlign: 'center' }}>
        <div className={`spinner${size === 'sm' ? ' spinner-sm' : ''}`} />
        {message && <p style={{ marginTop: '0.75rem', color: 'var(--text-muted)', fontSize: '0.9rem' }}>{message}</p>}
      </div>
    </div>
  );
  return spinner;
}
