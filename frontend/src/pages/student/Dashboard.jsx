import React, { useEffect, useState } from 'react';
import { BookOpen, AlertTriangle, Megaphone } from 'lucide-react';
import { Link } from 'react-router-dom';
import api from '../../api/axios';
import { useAuth } from '../../context/AuthContext';
import LoadingSpinner from '../../components/LoadingSpinner';
import Alert from '../../components/Alert';

/**
 * Student Dashboard — enrolled courses, low-attendance alerts (<75%), recent announcements.
 */
export default function StudentDashboard() {
  const { user } = useAuth();
  const [courses, setCourses] = useState([]);
  const [attendanceSummary, setAttendanceSummary] = useState([]);
  const [announcements, setAnnouncements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchAll = async () => {
      try {
        const [cRes, attRes, annRes] = await Promise.all([
          api.get('/courses'),
          api.get('/attendance/my'),
          api.get('/announcements'),
        ]);
        const myId = user?.id || user?._id;
        const myCourses = (cRes.data.data || []).filter((c) =>
          (c.students || []).some((s) => (s._id || s) === myId)
        );
        setCourses(myCourses);
        setAttendanceSummary(attRes.data.data || []);
        setAnnouncements((annRes.data.data || []).slice(0, 5));
      } catch {
        setError('Failed to load student dashboard.');
      } finally {
        setLoading(false);
      }
    };
    fetchAll();
  }, [user]);

  if (loading) return <LoadingSpinner message="Loading dashboard..." />;

  const lowAttendance = attendanceSummary.filter(
    (a) => a.total > 0 && (a.lowAttendance ?? a.percentage < (a.threshold ?? 75))
  );

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1 className="page-title">Welcome, {user?.name}</h1>
          <p className="page-subtitle">Student Dashboard</p>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <Link to="/student/timetable" className="btn btn-primary">View Timetable</Link>
          <Link to="/student/assignments" className="btn btn-secondary">Assignments</Link>
        </div>
      </div>

      {error && <Alert type="danger" message={error} />}

      {lowAttendance.map((item) => (
        <Alert
          key={item.course?._id || item.courseId}
          type="warning"
          message={`Low attendance alert in ${item.course?.code || ''} ${item.course?.name || ''}: ${item.percentage.toFixed(1)}% (below ${item.threshold ?? 75}% threshold).`}
        />
      ))}

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon"><BookOpen size={24} /></div>
          <div className="stat-value">{courses.length}</div>
          <div className="stat-label">Enrolled Courses</div>
        </div>
        <div className="stat-card">
          <div className="stat-icon" style={{ color: lowAttendance.length > 0 ? 'var(--danger)' : 'var(--success)' }}><AlertTriangle size={24} /></div>
          <div className="stat-value" style={{ color: lowAttendance.length > 0 ? 'var(--danger)' : 'var(--success)' }}>
            {lowAttendance.length}
          </div>
          <div className="stat-label">Low Attendance Alerts</div>
        </div>
        <div className="stat-card">
          <div className="stat-icon"><Megaphone size={24} /></div>
          <div className="stat-value">{announcements.length}</div>
          <div className="stat-label">Recent Announcements</div>
        </div>
      </div>

      <div className="grid-2">
        {/* Enrolled Courses */}
        <div className="card">
          <div className="card-header">
            <h2 className="card-title"><BookOpen size={18} /> Enrolled Courses</h2>
          </div>
          {courses.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state-icon"><BookOpen size={36} /></div>
              <h3>Not enrolled in any courses yet</h3>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {courses.map((c) => (
                <div key={c._id} style={{ padding: '0.85rem', borderRadius: '8px', background: 'var(--table-stripe)', border: '1px solid var(--border)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <strong>{c.code} — {c.name}</strong>
                    <span className="badge badge-secondary">{c.teacher?.name || 'TBA'}</span>
                  </div>
                  {c.description && <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginTop: '0.3rem' }}>{c.description}</p>}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent Announcements */}
        <div className="card">
          <div className="card-header">
            <h2 className="card-title"><Megaphone size={18} /> Recent Announcements</h2>
            <Link to="/student/announcements" className="btn btn-secondary btn-sm">View All</Link>
          </div>
          {announcements.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state-icon"><Megaphone size={36} /></div>
              <h3>No announcements</h3>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {announcements.map((a) => (
                <div key={a._id} style={{ paddingBottom: '0.75rem', borderBottom: '1px solid var(--border)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <strong>{a.title}</strong>
                    <span className="badge badge-primary">{a.course ? a.course.code : 'General'}</span>
                  </div>
                  <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>{a.message}</p>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
                    {new Date(a.createdAt).toLocaleDateString()}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
