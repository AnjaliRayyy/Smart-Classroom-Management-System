import React, { useEffect, useState } from 'react';
import { BarChart3, AlertTriangle } from 'lucide-react';
import api from '../../api/axios';
import LoadingSpinner from '../../components/LoadingSpinner';
import Alert, { toast } from '../../components/Alert';

/**
 * Student Attendance — view own attendance % per course and session history.
 */
export default function StudentAttendance() {
  const [summary, setSummary] = useState([]);
  const [selectedCourse, setSelectedCourse] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAttendance = async () => {
      try {
        const { data } = await api.get('/attendance/my');
        const list = data.data || [];
        setSummary(list);
        if (list.length > 0) {
          setSelectedCourse(list[0].course?._id || list[0].courseId || '');
        }
      } catch {
        toast('Failed to load attendance.', 'danger');
      } finally {
        setLoading(false);
      }
    };
    fetchAttendance();
  }, []);

  if (loading) return <LoadingSpinner message="Loading attendance..." />;

  const activeItem = summary.find((s) => (s.course?._id || s.courseId) === selectedCourse);

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1 className="page-title"><BarChart3 size={24} /> My Attendance</h1>
          <p className="page-subtitle">Attendance percentage and session history</p>
        </div>
      </div>

      {summary.length === 0 ? (
        <div className="card">
          <div className="empty-state">
            <div className="empty-state-icon"><BarChart3 size={36} /></div>
            <h3>No attendance records yet</h3>
          </div>
        </div>
      ) : (
        <>
          <div className="grid-auto" style={{ marginBottom: '1.5rem' }}>
            {summary.map((item) => {
              const cid = item.course?._id || item.courseId;
              const pct = item.percentage ?? 0;
              const threshold = item.threshold ?? 75;
              const isLow = item.lowAttendance ?? (item.total > 0 && pct < threshold);
              const barClass = pct >= threshold ? 'high' : pct >= Math.max(0, threshold - 15) ? 'medium' : 'low';
              return (
                <div
                  key={cid}
                  className="card"
                  style={{
                    cursor: 'pointer',
                    borderColor: selectedCourse === cid ? 'var(--primary)' : undefined,
                  }}
                  onClick={() => setSelectedCourse(cid)}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                    <strong>{item.course?.code}</strong>
                    <span className={`badge ${isLow ? 'badge-danger' : 'badge-success'}`}>
                      {pct.toFixed(1)}%
                    </span>
                  </div>
                  <div style={{ fontSize: '0.9rem', marginBottom: '0.75rem' }}>{item.course?.name}</div>
                  <div className="attendance-bar">
                    <div className={`attendance-bar-fill ${barClass}`} style={{ width: `${Math.min(100, pct)}%` }} />
                  </div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '0.5rem' }}>
                    Present: {item.present ?? 0} / {item.total ?? 0} sessions
                  </div>
                  {isLow && (
                    <div style={{ fontSize: '0.75rem', color: 'var(--danger)', marginTop: '0.25rem', fontWeight: 600 }}>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
                      <AlertTriangle size={14} /> Below {threshold}% requirement
                    </span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {activeItem && (
            <div className="card">
              <div className="card-header">
                <h2 className="card-title">
                  Session History — {activeItem.course?.code} {activeItem.course?.name}
                </h2>
              </div>
              {activeItem.percentage < 75 && activeItem.total > 0 && (
                <Alert
                  type="warning"
                  message="Your attendance in this course is below 75%. Please attend upcoming classes regularly."
                />
              )}
              {!activeItem.sessions?.length ? (
                <p style={{ color: 'var(--text-muted)' }}>No sessions recorded yet.</p>
              ) : (
                <div className="table-wrapper">
                  <table className="table">
                    <thead>
                      <tr>
                        <th>Date</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {activeItem.sessions.map((s, i) => (
                        <tr key={s._id || i}>
                          <td>{new Date(s.date).toLocaleDateString()}</td>
                          <td>
                            <span className={`badge ${s.status === 'Present' ? 'badge-success' : 'badge-danger'}`}>
                              {s.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
