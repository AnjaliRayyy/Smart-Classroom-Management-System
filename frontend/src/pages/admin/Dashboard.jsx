import React, { useEffect, useState } from 'react';
import { Users, GraduationCap, BookOpen, Building2, Clock, CheckCircle2, SlidersHorizontal } from 'lucide-react';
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
  const [threshold, setThreshold] = useState(75);
  const [savingThreshold, setSavingThreshold] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchData = async () => {
    try {
      const [uRes, cRes, rRes, sRes] = await Promise.all([
        api.get('/users'),
        api.get('/courses'),
        api.get('/classrooms'),
        api.get('/settings').catch(() => ({ data: { data: { attendanceThreshold: 75 } } })),
      ]);
      const users = uRes.data.data || [];
      const courses = cRes.data.data || [];
      const classrooms = rRes.data.data || [];
      const pendingTeachers = users.filter((u) => u.role === 'teacher' && !u.isApproved);
      setThreshold(sRes.data?.data?.attendanceThreshold ?? 75);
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

  const handleThresholdSave = async (e) => {
    e.preventDefault();
    const val = Number(threshold);
    if (Number.isNaN(val) || val < 0 || val > 100) {
      toast('Threshold must be between 0 and 100.', 'danger');
      return;
    }
    setSavingThreshold(true);
    try {
      const { data } = await api.put('/settings', { attendanceThreshold: val });
      setThreshold(data.data.attendanceThreshold);
      toast(data.message || `Threshold updated to ${val}%`, 'success');
    } catch (err) {
      toast(err.response?.data?.message || 'Failed to update threshold.', 'danger');
    } finally {
      setSavingThreshold(false);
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

      {/* Attendance Threshold Setting */}
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div className="card-header">
          <h2 className="card-title"><SlidersHorizontal size={18} /> Attendance Threshold Policy</h2>
          <span className="badge badge-primary">Current: {threshold}%</span>
        </div>
        <form onSubmit={handleThresholdSave} style={{ display: 'flex', alignItems: 'flex-end', gap: '1rem', flexWrap: 'wrap' }}>
          <div className="form-group" style={{ marginBottom: 0, maxWidth: 260 }}>
            <label className="form-label" htmlFor="attendance-threshold">
              Minimum Required Attendance (%)
            </label>
            <input
              id="attendance-threshold"
              type="number"
              min="0"
              max="100"
              step="1"
              className="form-control"
              value={threshold}
              onChange={(e) => setThreshold(e.target.value)}
            />
          </div>
          <button type="submit" className="btn btn-primary" disabled={savingThreshold}>
            {savingThreshold ? 'Saving...' : 'Save Threshold'}
          </button>
          <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
            Students below {threshold}% receive automatic low-attendance alerts.
          </span>
        </form>
      </div>

      {/* Pending Teachers */}
      <div className="card">
        <div className="card-header">
          <h2 className="card-title"><Clock size={18} /> Pending Teacher Approvals</h2>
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
