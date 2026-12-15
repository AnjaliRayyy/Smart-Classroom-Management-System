import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  BookOpen,
  Building2,
  Calendar,
  User,
  CheckSquare,
  ClipboardList,
  FileText,
  Megaphone,
  FileEdit,
  Trophy,
  KeyRound,
  BarChart3,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const NAV_LINKS = {
  admin: [
    { to: '/admin', label: 'Dashboard', icon: <LayoutDashboard size={18} />, end: true },
    { to: '/admin/users', label: 'Users', icon: <Users size={18} /> },
    { to: '/admin/courses', label: 'Courses', icon: <BookOpen size={18} /> },
    { to: '/admin/classrooms', label: 'Classrooms', icon: <Building2 size={18} /> },
    { to: '/admin/timetable', label: 'Timetable', icon: <Calendar size={18} /> },
    { to: '/admin/attendance', label: 'Attendance Reports', icon: <BarChart3 size={18} /> },
    { to: '/admin/profile', label: 'Profile', icon: <User size={18} /> },
  ],
  teacher: [
    { to: '/teacher', label: 'Dashboard', icon: <LayoutDashboard size={18} />, end: true },
    { to: '/teacher/attendance/mark', label: 'Mark Attendance', icon: <CheckSquare size={18} /> },
    { to: '/teacher/attendance/view', label: 'View Attendance', icon: <ClipboardList size={18} /> },
    { to: '/teacher/materials', label: 'Study Materials', icon: <FileText size={18} /> },
    { to: '/teacher/announcements', label: 'Announcements', icon: <Megaphone size={18} /> },
    { to: '/teacher/assignments', label: 'Assignments', icon: <FileEdit size={18} /> },
    { to: '/teacher/results', label: 'Exam Results', icon: <Trophy size={18} /> },
    { to: '/teacher/booking', label: 'Room Booking', icon: <KeyRound size={18} /> },
    { to: '/teacher/profile', label: 'Profile', icon: <User size={18} /> },
  ],
  student: [
    { to: '/student', label: 'Dashboard', icon: <LayoutDashboard size={18} />, end: true },
    { to: '/student/timetable', label: 'Timetable', icon: <Calendar size={18} /> },
    { to: '/student/attendance', label: 'Attendance', icon: <BarChart3 size={18} /> },
    { to: '/student/materials', label: 'Materials', icon: <FileText size={18} /> },
    { to: '/student/announcements', label: 'Announcements', icon: <Megaphone size={18} /> },
    { to: '/student/assignments', label: 'Assignments', icon: <FileEdit size={18} /> },
    { to: '/student/results', label: 'Results', icon: <Trophy size={18} /> },
    { to: '/student/profile', label: 'Profile', icon: <User size={18} /> },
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
          {collapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
        </button>
      </div>
    </aside>
  );
}
