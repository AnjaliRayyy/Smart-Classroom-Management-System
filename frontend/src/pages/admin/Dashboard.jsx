import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Users, GraduationCap, BookOpen, Building2, Clock, CheckCircle2, SlidersHorizontal } from 'lucide-react';
import api from '../../api/axios';
import LoadingSpinner from '../../components/LoadingSpinner';
import Modal from '../../components/Modal';
import Alert, { toast } from '../../components/Alert';

/**
 * Admin Dashboard — overview stats, attendance threshold policy, and pending user approvals.
 */
export default function AdminDashboard() {
  const [stats, setStats] = useState(null);
  const [pending, setPending] = useState([]);
  const [courses, setCourses] = useState([]);
  const [threshold, setThreshold] = useState(75);
  const [savingThreshold, setSavingThreshold] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Post-approval course assignment modal for students
  const [assignStudent, setAssignStudent] = useState(null);
  const [selectedCourseIds, setSelectedCourseIds] = useState([]);
  const [assigningCourses, setAssigningCourses] = useState(false);

  const fetchData = async () => {
    try {
      const [uRes, cRes, rRes, sRes] = await Promise.all([
        api.get('/users'),
        api.get('/courses'),
        api.get('/classrooms'),
        api.get('/settings').catch(() => ({ data: { data: { attendanceThreshold: 75 } } })),
      ]);
      const users = uRes.data.data || [];
      const allCourses = cRes.data.data || [];
      const classrooms = rRes.data.data || [];
      const pendingUsers = users.filter((u) => u.role !== 'admin' && !u.isApproved);
      setCourses(allCourses);
      setThreshold(sRes.data?.data?.attendanceThreshold ?? 75);
      setStats({
        students: users.filter((u) => u.role === 'student' && u.isApproved).length,
        teachers: users.filter((u) => u.role === 'teacher' && u.isApproved).length,
        courses: allCourses.length,
        classrooms: classrooms.length,
        pendingApprovals: pendingUsers.length,
      });
      setPending(pendingUsers);
    } catch {
      setError('Failed to load dashboard data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  const approveUser = async (userObj) => {
    try {
      await api.patch(`/users/${userObj._id}/approve`, { isApproved: true });
      toast(`${userObj.role === 'student' ? 'Student' : 'Teacher'} approved!`, 'success');
      setPending((p) => p.filter((u) => u._id !== userObj._id));
      setStats((s) =>
        s
          ? {
              ...s,
              pendingApprovals: Math.max(0, (s.pendingApprovals || 1) - 1),
              teachers: userObj.role === 'teacher' ? (s.teachers || 0) + 1 : s.teachers,
              students: userObj.role === 'student' ? (s.students || 0) + 1 : s.students,
            }
          : s
      );

      if (userObj.role === 'student') {
        setAssignStudent(userObj);
        setSelectedCourseIds([]);
      }
    } catch {
      toast('Approval failed.', 'danger');
    }
  };

  const toggleCourseSelection = (courseId) => {
    setSelectedCourseIds((prev) =>
      prev.includes(courseId) ? prev.filter((id) => id !== courseId) : [...prev, courseId]
    );
  };

  const handleAssignCourses = async () => {
    if (!assignStudent) return;
    if (selectedCourseIds.length === 0) {
      toast('Select at least one course or click Skip.', 'warning');
      return;
    }
    setAssigningCourses(true);
    try {
      await Promise.all(
        selectedCourseIds.map((courseId) =>
          api.post('/users/enroll', { studentId: assignStudent._id, courseId })
        )
      );
      toast(`Assigned ${selectedCourseIds.length} course(s) to ${assignStudent.name}.`, 'success');
      setAssignStudent(null);
      setSelectedCourseIds([]);
    } catch (err) {
      toast(err.response?.data?.message || 'Failed to assign courses.', 'danger');
    } finally {
      setAssigningCourses(false);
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
            { label: 'Pending Approvals', value: stats.pendingApprovals ?? 0, icon: <Clock size={22} /> },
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

      {/* Pending Approvals (Teachers & Students) */}
      <div className="card">
        <div className="card-header">
          <h2 className="card-title"><Clock size={18} /> Pending Approvals ({pending.length})</h2>
          <Link to="/admin/users" className="btn btn-secondary btn-sm">View All Users</Link>
        </div>
        {pending.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon"><CheckCircle2 size={36} /></div>
            <h3>No pending approvals</h3>
            <p>All teacher and student accounts have been reviewed.</p>
          </div>
        ) : (
          <div className="table-wrapper">
            <table className="table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Role</th>
                  <th>Roll / ID</th>
                  <th>Email</th>
                  <th>Registered</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {pending.map((u) => (
                  <tr key={u._id}>
                    <td><strong>{u.name}</strong></td>
                    <td>
                      <span className={`badge ${u.role === 'teacher' ? 'badge-warning' : 'badge-secondary'}`}>
                        {u.role}
                      </span>
                    </td>
                    <td>{u.rollNumber || u.employeeId || '—'}</td>
                    <td>{u.email || '—'}</td>
                    <td>{new Date(u.createdAt).toLocaleDateString()}</td>
                    <td>
                      <button className="btn btn-success btn-sm" onClick={() => approveUser(u)}>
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

      {/* Assign Courses Modal (triggered after approving a student) */}
      <Modal
        isOpen={Boolean(assignStudent)}
        title={`Assign Courses — ${assignStudent?.name || ''}`}
        onCancel={() => { setAssignStudent(null); setSelectedCourseIds([]); }}
        onConfirm={handleAssignCourses}
        confirmLabel="Assign Courses"
        cancelLabel="Skip"
        loading={assigningCourses}
      >
        {assignStudent && (
          <div>
            <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)', marginBottom: '0.75rem' }}>
              <strong>{assignStudent.name}</strong> ({assignStudent.rollNumber || assignStudent.email}) is now approved.
              Select courses to enroll this student in:
            </p>
            {courses.length === 0 ? (
              <p style={{ color: 'var(--text-muted)' }}>No courses available yet.</p>
            ) : (
              <>
                <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.75rem' }}>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => setSelectedCourseIds(courses.map((c) => c._id))}
                  >
                    Select All
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => setSelectedCourseIds([])}
                  >
                    Clear All
                  </button>
                </div>
                <div style={{ maxHeight: '280px', overflowY: 'auto', display: 'grid', gap: '0.5rem' }}>
                  {courses.map((c) => (
                    <label
                      key={c._id}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.6rem',
                        padding: '0.55rem 0.75rem',
                        borderRadius: '6px',
                        border: '1px solid var(--border)',
                        background: 'var(--table-stripe)',
                        cursor: 'pointer',
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={selectedCourseIds.includes(c._id)}
                        onChange={() => toggleCourseSelection(c._id)}
                      />
                      <span>
                        <strong>{c.code}</strong> — {c.name}
                      </span>
                    </label>
                  ))}
                </div>
              </>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
