import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Menu, GraduationCap, Moon, Sun, ShieldCheck, BookOpen, UserCheck, LogOut } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';

const ROLE_LABELS = {
  admin: <><ShieldCheck size={14} /> Admin</>,
  teacher: <><UserCheck size={14} /> Teacher</>,
  student: <><BookOpen size={14} /> Student</>,
};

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
          <Menu size={18} />
        </button>
        <Link to="/" className="navbar-brand">
          <GraduationCap size={24} />
          <span>SCMS</span>
        </Link>
      </div>

      <div className="navbar-actions">
        {/* Theme toggle */}
        <button className="navbar-toggle-btn" onClick={toggleTheme} title="Toggle theme">
          {theme === 'light' ? <><Moon size={15} /> Dark</> : <><Sun size={15} /> Light</>}
        </button>

        {user && (
          <>
            <Link
              to={`/${user.role}/profile`}
              className="navbar-user"
              style={{ textDecoration: 'none', color: 'inherit' }}
              title="View Profile"
            >
              <strong>{user.name}</strong> · {ROLE_LABELS[user.role] || user.role}
            </Link>
            <button className="btn btn-secondary btn-sm" onClick={handleLogout}>
              <LogOut size={14} /> Logout
            </button>
          </>
        )}
      </div>
    </header>
  );
}
