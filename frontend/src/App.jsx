import React, { useState } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import Navbar from './components/Navbar';
import Sidebar from './components/Sidebar';
import PrivateRoute from './components/PrivateRoute';
import RoleRoute from './components/RoleRoute';
import { ToastContainer } from './components/Alert';

// Auth pages
import Login from './pages/auth/Login';
import Register from './pages/auth/Register';
import Profile from './pages/common/Profile';

// Admin pages
import AdminDashboard from './pages/admin/Dashboard';
import UserManagement from './pages/admin/UserManagement';
import CourseManagement from './pages/admin/CourseManagement';
import ClassroomManagement from './pages/admin/ClassroomManagement';
import TimetableManagement from './pages/admin/TimetableManagement';

// Teacher pages
import TeacherDashboard from './pages/teacher/Dashboard';
import AttendanceMark from './pages/teacher/AttendanceMark';
import AttendanceView from './pages/teacher/AttendanceView';
import StudyMaterial from './pages/teacher/StudyMaterial';
import TeacherAnnouncements from './pages/teacher/Announcements';
import TeacherAssignments from './pages/teacher/Assignments';
import ExamResults from './pages/teacher/ExamResults';
import RoomBooking from './pages/teacher/RoomBooking';

// Student pages
import StudentDashboard from './pages/student/Dashboard';
import StudentTimetable from './pages/student/Timetable';
import StudentAttendance from './pages/student/Attendance';
import StudentMaterials from './pages/student/Materials';
import StudentAnnouncements from './pages/student/Announcements';
import StudentAssignments from './pages/student/Assignments';
import StudentResults from './pages/student/Results';

/**
 * Authenticated shell with Navbar and collapsible Sidebar.
 * @param {{ children: React.ReactNode }} props
 */
function AppLayout({ children }) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleMenuToggle = () => {
    if (window.innerWidth <= 768) {
      setMobileOpen((o) => !o);
    } else {
      setCollapsed((c) => !c);
    }
  };

  return (
    <div className="app-layout">
      <Sidebar
        collapsed={collapsed}
        mobileOpen={mobileOpen}
        onToggle={() => setCollapsed((c) => !c)}
      />
      <div className="main-content">
        <Navbar onMenuToggle={handleMenuToggle} />
        <main style={{ flex: 1 }} onClick={() => mobileOpen && setMobileOpen(false)}>
          {children}
        </main>
      </div>
    </div>
  );
}

/**
 * RoleRedirect — redirects "/" to the user's role home page.
 */
function RoleRedirect() {
  const { user, isAuthenticated } = useAuth();
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (user?.role === 'admin') return <Navigate to="/admin" replace />;
  if (user?.role === 'teacher') return <Navigate to="/teacher" replace />;
  return <Navigate to="/student" replace />;
}

/**
 * App — root router configuration.
 */
export default function App() {
  return (
    <>
      <ToastContainer />
      <Routes>
        {/* Public Auth Routes */}
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/" element={<RoleRedirect />} />

        {/* Admin Routes */}
        <Route
          path="/admin/*"
          element={
            <PrivateRoute>
              <RoleRoute roles={['admin']}>
                <AppLayout>
                  <Routes>
                    <Route path="/" element={<AdminDashboard />} />
                    <Route path="users" element={<UserManagement />} />
                    <Route path="courses" element={<CourseManagement />} />
                    <Route path="classrooms" element={<ClassroomManagement />} />
                    <Route path="timetable" element={<TimetableManagement />} />
                    <Route path="attendance" element={<AttendanceView />} />
                    <Route path="profile" element={<Profile />} />
                    <Route path="*" element={<Navigate to="/admin" replace />} />
                  </Routes>
                </AppLayout>
              </RoleRoute>
            </PrivateRoute>
          }
        />

        {/* Teacher Routes */}
        <Route
          path="/teacher/*"
          element={
            <PrivateRoute>
              <RoleRoute roles={['teacher']}>
                <AppLayout>
                  <Routes>
                    <Route path="/" element={<TeacherDashboard />} />
                    <Route path="attendance/mark" element={<AttendanceMark />} />
                    <Route path="attendance/view" element={<AttendanceView />} />
                    <Route path="materials" element={<StudyMaterial />} />
                    <Route path="announcements" element={<TeacherAnnouncements />} />
                    <Route path="assignments" element={<TeacherAssignments />} />
                    <Route path="results" element={<ExamResults />} />
                    <Route path="booking" element={<RoomBooking />} />
                    <Route path="profile" element={<Profile />} />
                    <Route path="*" element={<Navigate to="/teacher" replace />} />
                  </Routes>
                </AppLayout>
              </RoleRoute>
            </PrivateRoute>
          }
        />

        {/* Student Routes */}
        <Route
          path="/student/*"
          element={
            <PrivateRoute>
              <RoleRoute roles={['student']}>
                <AppLayout>
                  <Routes>
                    <Route path="/" element={<StudentDashboard />} />
                    <Route path="timetable" element={<StudentTimetable />} />
                    <Route path="attendance" element={<StudentAttendance />} />
                    <Route path="materials" element={<StudentMaterials />} />
                    <Route path="announcements" element={<StudentAnnouncements />} />
                    <Route path="assignments" element={<StudentAssignments />} />
                    <Route path="results" element={<StudentResults />} />
                    <Route path="profile" element={<Profile />} />
                    <Route path="*" element={<Navigate to="/student" replace />} />
                  </Routes>
                </AppLayout>
              </RoleRoute>
            </PrivateRoute>
          }
        />

        {/* Fallback */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  );
}
