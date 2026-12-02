import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';

const NAV_LINKS = {
  admin: [
    { to: '/admin', label: 'Dashboard', icon: '🏠', end: true },
    { to: '/admin/users', label: 'Users', icon: '👥' },
    { to: '/admin/courses', label: 'Courses', icon: '📚' },
    { to: '/admin/classrooms', label: 'Classrooms', icon: '🏫' },
    { to: '/admin/timetable', label: 'Timetable', icon: '📅' },
  ],
  teacher: [
    { to: '/teacher', label: 'Dashboard', icon: '🏠', end: true },
    { to: '/teacher/attendance/mark', label: 'Mark Attendance', icon: '✅' },
    { to: '/teacher/attendance/view', label: 'View Attendance', icon: '📋' },
    { to: '/teacher/materials', label: 'Study Materials', icon: '📄' },
    { to: '/teacher/announcements', label: 'Announcements', icon: '📢' },
    { to: '/teacher/assignments', label: 'Assignments', icon: '📝' },
    { to: '/teacher/results', label: 'Exam Results', icon: '🏆' },
    { to: '/teacher/booking', label: 'Room Booking', icon: '🔑' },
  ],
  student: [
    { to: '/student', label: 'Dashboard', icon: '🏠', end: true },
    { to: '/student/timetable', label: 'Timetable', icon: '📅' },
    { to: '/student/attendance', label: 'Attendance', icon: '📊' },
    { to: '/student/materials', label: 'Materials', icon: '📄' },
    { to: '/student/announcements', label: 'Announcements', icon: '📢' },
    { to: '/student/assignments', label: 'Assignments', icon: '📝' },
    { to: '/student/results', label: 'Results', icon: '🏆' },
  ],
};

/**
 * Sidebar — collapsible role-based navigation sidebar.
 * @param {{ collapsed: boolean, mobileOpen: boolean, onToggle: () => void }} props
 */
export default function Sidebar({ collapsed, mobileOpen, onToggle }) {
  const { user } = useAuth();
  const links = NAV_LINKS[user?.role] || [];

  return (
    <aside className={`sidebar${collapsed ? ' collapsed' : ''}${mobileOpen ? ' mobile-open' : ''}`}>
      <nav className="sidebar-nav">
        {links.map(({ to, label, icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) => (isActive ? 'active' : undefined)}
          >
            <span className="nav-icon">{icon}</span>
            <span className="nav-label">{label}</span>
          </NavLink>
        ))}
      </nav>
      <div className="sidebar-toggle">
        <button onClick={onToggle} title={collapsed ? 'Expand' : 'Collapse'}>
          {collapsed ? '▶' : '◀'}
        </button>
      </div>
    </aside>
  );
}
