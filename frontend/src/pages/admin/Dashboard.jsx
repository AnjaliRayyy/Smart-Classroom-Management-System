import React, { useEffect, useState } from 'react';
import { Users, GraduationCap, BookOpen, Building2, Clock, CheckCircle2 } from 'lucide-react';
import api from '../../api/axios';
import LoadingSpinner from '../../components/LoadingSpinner';
import Alert from '../../components/Alert';
import { toast } from '../../components/Alert';
import { Link } from 'react-router-dom';

/**
 * Admin Dashboard — overview stats and pending teacher approvals.
 */
export default function AdminDashboard() {
  const [stats, setStats] = useState(null);
  const [pending, setPending] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchData = async () => {
    try {
      const [uRes, cRes, rRes] = await Promise.all([
        api.get('/users'),
        api.get('/courses'),
        api.get('/classrooms'),
      ]);
      const users = uRes.data.data || [];
      const courses = cRes.data.data || [];
      const classrooms = rRes.data.data || [];
      const pendingTeachers = users.filter((u) => u.role === 'teacher' && !u.isApproved);
      setStats({
        students: users.filter((u) => u.role === 'student').length,
        teachers: users.filter((u) => u.role === 'teacher' && u.isApproved).length,
        courses: courses.length,
        classrooms: classrooms.length,
        pendingTeachers: pendingTeachers.length,
      });
      setPending(pendingTeachers);
    } catch (err) {
      setError('Failed to load dashboard data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  const approveTeacher = async (id) => {
    try {
      await api.patch(`/users/${id}/approve`);
      toast('Teacher approved!', 'success');
      setPending((p) => p.filter((u) => u._id !== id));
      setStats((s) => s ? { ...s, pendingTeachers: (s.pendingTeachers || 1) - 1, teachers: (s.teachers || 0) + 1 } : s);
    } catch {
      toast('Approval failed.', 'danger');
    }
  };

  if (loading) return <LoadingSpinner message="Loading dashboard..." />;

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1 className="page-title">Admin Dashboard</h1>
          <p className="page-subtitle">System overview and quick actions</p>
        </div>
      </div>

      {error && <Alert type="danger" message={error} />}

      {stats && (
        <div className="stats-grid">
          {[
            { label: 'Total Students', value: stats.students ?? 0, icon: <Users size={22} /> },
            { label: 'Total Teachers', value: stats.teachers ?? 0, icon: <GraduationCap size={22} /> },
            { label: 'Total Courses', value: stats.courses ?? 0, icon: <BookOpen size={22} /> },
            { label: 'Classrooms', value: stats.classrooms ?? 0, icon: <Building2 size={22} /> },
            { label: 'Pending Approvals', value: stats.pendingTeachers ?? 0, icon: <Clock size={22} /> },
          ].map(({ label, value, icon }) => (
            <div className="stat-card" key={label}>
              <div className="stat-icon">{icon}</div>
              <div className="stat-value">{value}</div>
              <div className="stat-label">{label}</div>
            </div>
          ))}
        </div>
      )}

      {/* Pending Teachers */}
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">⏳ Pending Teacher Approvals</h2>
          <Link to="/admin/users" className="btn btn-secondary btn-sm">View All Users</Link>
        </div>
        {pending.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon"><CheckCircle2 size={36} /></div>
            <h3>No pending approvals</h3>
            <p>All teacher accounts have been reviewed.</p>
          </div>
        ) : (
          <div className="table-wrapper">
            <table className="table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Registered</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {pending.map((u) => (
                  <tr key={u._id}>
                    <td>{u.name}</td>
                    <td>{u.email}</td>
                    <td>{new Date(u.createdAt).toLocaleDateString()}</td>
                    <td>
                      <button className="btn btn-success btn-sm" onClick={() => approveTeacher(u._id)}>
                        Approve
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
