import React, { useEffect, useState } from 'react';
import { BookOpen, Users, Calendar, Coffee, Building2, Megaphone } from 'lucide-react';
import { Link } from 'react-router-dom';
import api from '../../api/axios';
import { useAuth } from '../../context/AuthContext';
import LoadingSpinner from '../../components/LoadingSpinner';
import Alert from '../../components/Alert';

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

/**
 * Teacher Dashboard — my courses, today's classes, recent announcements.
 */
export default function TeacherDashboard() {
  const { user } = useAuth();
  const [courses, setCourses] = useState([]);
  const [todayClasses, setTodayClasses] = useState([]);
  const [extraClasses, setExtraClasses] = useState([]);
  const [announcements, setAnnouncements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchAll = async () => {
      try {
        const [cRes, tRes, bRes, aRes] = await Promise.all([
          api.get('/courses'),
          api.get('/timetable'),
          api.get('/bookings').catch(() => ({ data: { data: [] } })),
          api.get('/announcements'),
        ]);
        const myId = user?.id || user?._id;
        const myCourses = (cRes.data.data || []).filter(
          (c) => (c.teacher?._id || c.teacher) === myId
        );
        setCourses(myCourses);

        const todayName = DAYS[new Date().getDay()];
        const myTimetable = (tRes.data.data || [])
          .filter((slot) => (slot.teacher?._id || slot.teacher) === myId && slot.day === todayName)
          .sort((a, b) => a.startTime.localeCompare(b.startTime));
        setTodayClasses(myTimetable);

        const todayStr = new Date().toISOString().slice(0, 10);
        setExtraClasses(
          (bRes.data.data || []).filter((b) => new Date(b.date).toISOString().slice(0, 10) >= todayStr)
        );

        setAnnouncements((aRes.data.data || []).slice(0, 5));
      } catch {
        setError('Failed to load teacher dashboard.');
      } finally {
        setLoading(false);
      }
    };
    fetchAll();
  }, [user]);

  if (loading) return <LoadingSpinner message="Loading dashboard..." />;

  const totalStudents = courses.reduce((sum, c) => sum + (c.students?.length || 0), 0);

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1 className="page-title">Welcome, {user?.name}</h1>
          <p className="page-subtitle">Teacher Dashboard · {DAYS[new Date().getDay()]}</p>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <Link to="/teacher/attendance/mark" className="btn btn-primary">Mark Attendance</Link>
          <Link to="/teacher/announcements" className="btn btn-secondary">Post Announcement</Link>
        </div>
      </div>

      {error && <Alert type="danger" message={error} />}

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon"><BookOpen size={24} /></div>
          <div className="stat-value">{courses.length}</div>
          <div className="stat-label">My Courses</div>
        </div>
        <div className="stat-card">
          <div className="stat-icon"><Users size={24} /></div>
          <div className="stat-value">{totalStudents}</div>
          <div className="stat-label">Enrolled Students</div>
        </div>
        <div className="stat-card">
          <div className="stat-icon"><Calendar size={24} /></div>
          <div className="stat-value">{todayClasses.length}</div>
          <div className="stat-label">Classes Today</div>
        </div>
      </div>

      <div className="grid-2">
        {/* Today's Classes */}
        <div className="card">
          <div className="card-header">
            <h2 className="card-title"><Calendar size={18} /> Today's Classes</h2>
          </div>
          {todayClasses.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state-icon"><Coffee size={36} /></div>
              <h3>No classes scheduled today</h3>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {todayClasses.map((slot) => (
                <div key={slot._id} style={{ padding: '0.85rem', borderRadius: '8px', background: 'var(--table-stripe)', border: '1px solid var(--border)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <strong>{slot.course?.code} — {slot.course?.name}</strong>
                    <span className="badge badge-primary">{slot.startTime} - {slot.endTime}</span>
                  </div>
                  <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginTop: '0.35rem', display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
                    <Building2 size={14} /> Room {slot.classroom?.roomNumber}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* My Courses */}
        <div className="card">
          <div className="card-header">
            <h2 className="card-title"><BookOpen size={18} /> My Courses</h2>
          </div>
          {courses.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state-icon"><BookOpen size={36} /></div>
              <h3>No courses assigned yet</h3>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {courses.map((c) => (
                <div key={c._id} style={{ padding: '0.85rem', borderRadius: '8px', background: 'var(--table-stripe)', border: '1px solid var(--border)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <strong>{c.code} — {c.name}</strong>
                    <span className="badge badge-secondary">{c.students?.length || 0} students</span>
                  </div>
                  {c.description && <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginTop: '0.3rem' }}>{c.description}</p>}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Upcoming Extra Classes */}
      <div className="card" style={{ marginTop: '1.5rem' }}>
        <div className="card-header">
          <h2 className="card-title"><Calendar size={18} /> Upcoming Extra Classes ({extraClasses.length})</h2>
          <Link to="/teacher/booking" className="btn btn-secondary btn-sm">Manage Bookings</Link>
        </div>
        {extraClasses.length === 0 ? (
          <p style={{ color: 'var(--text-muted)' }}>No upcoming extra classes booked.</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
            {extraClasses.map((b) => (
              <div key={b._id} style={{ padding: '0.75rem', borderRadius: '8px', background: 'var(--table-stripe)', border: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
                <div>
                  <strong>{b.course?.code} — {b.course?.name}</strong>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                    {new Date(b.date).toLocaleDateString()} · Room {b.classroom?.roomNumber || 'TBA'}
                  </div>
                </div>
                <span className="badge badge-warning">{b.startTime} – {b.endTime}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Recent Announcements */}
      <div className="card" style={{ marginTop: '1.5rem' }}>
        <div className="card-header">
          <h2 className="card-title"><Megaphone size={18} /> Recent Announcements</h2>
          <Link to="/teacher/announcements" className="btn btn-secondary btn-sm">Manage</Link>
        </div>
        {announcements.length === 0 ? (
          <p style={{ color: 'var(--text-muted)' }}>No recent announcements.</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {announcements.map((a) => (
              <div key={a._id} style={{ paddingBottom: '0.75rem', borderBottom: '1px solid var(--border)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <strong>{a.title}</strong>
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                    {a.course ? `${a.course.code}` : 'General'} · {new Date(a.createdAt).toLocaleDateString()}
                  </span>
                </div>
                <p style={{ fontSize: '0.875rem', marginTop: '0.25rem', color: 'var(--text-muted)' }}>{a.message}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
