import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';

const ROLE_LABELS = { admin: '🛡 Admin', teacher: '🎓 Teacher', student: '🎒 Student' };

/**
 * Navbar — top navigation bar with branding, user info, theme toggle, logout.
 * @param {{ onMenuToggle: () => void }} props
 */
export default function Navbar({ onMenuToggle }) {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <header className="navbar">
      <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
        {/* Hamburger for mobile / sidebar toggle */}
        <button className="navbar-toggle-btn" onClick={onMenuToggle} title="Toggle menu">
          ☰
        </button>
        <Link to="/" className="navbar-brand">
          <span style={{ fontSize: '1.5rem' }}>🎓</span>
          <span>SCMS</span>
        </Link>
      </div>

      <div className="navbar-actions">
        {/* Theme toggle */}
        <button className="navbar-toggle-btn" onClick={toggleTheme} title="Toggle theme">
          {theme === 'light' ? '🌙 Dark' : '☀️ Light'}
        </button>

        {user && (
          <>
            <span className="navbar-user">
              <strong>{user.name}</strong> · {ROLE_LABELS[user.role] || user.role}
            </span>
            <button className="btn btn-secondary btn-sm" onClick={handleLogout}>
              Logout
            </button>
          </>
        )}
      </div>
    </header>
  );
}
