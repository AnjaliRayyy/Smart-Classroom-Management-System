import React, { useEffect, useState } from 'react';
import { Calendar, Building2, GraduationCap } from 'lucide-react';
import api from '../../api/axios';
import LoadingSpinner from '../../components/LoadingSpinner';
import { toast } from '../../components/Alert';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

/**
 * Student Timetable — weekly timetable for enrolled courses.
 */
export default function StudentTimetable() {
  const [entries, setEntries] = useState([]);
  const [extraClasses, setExtraClasses] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchTimetable = async () => {
      try {
        const [tRes, bRes] = await Promise.all([
          api.get('/timetable'),
          api.get('/bookings').catch(() => ({ data: { data: [] } })),
        ]);
        setEntries(tRes.data.data || []);
        const todayStr = new Date().toISOString().slice(0, 10);
        const upcoming = (bRes.data.data || []).filter(
          (b) => new Date(b.date).toISOString().slice(0, 10) >= todayStr
        );
        setExtraClasses(upcoming);
      } catch {
        toast('Failed to load timetable.', 'danger');
      } finally {
        setLoading(false);
      }
    };
    fetchTimetable();
  }, []);

  if (loading) return <LoadingSpinner message="Loading timetable..." />;

  const byDay = DAYS.reduce((acc, d) => {
    acc[d] = entries
      .filter((e) => e.day === d)
      .sort((a, b) => a.startTime.localeCompare(b.startTime));
    return acc;
  }, {});

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1 className="page-title"><Calendar size={24} /> Weekly Timetable</h1>
          <p className="page-subtitle">Your scheduled classes for enrolled courses</p>
        </div>
      </div>

      {entries.length === 0 ? (
        <div className="card">
          <div className="empty-state">
            <div className="empty-state-icon"><Calendar size={36} /></div>
            <h3>No classes scheduled</h3>
            <p>Your timetable will appear here once courses are scheduled.</p>
          </div>
        </div>
      ) : (
        <div className="grid-3">
          {DAYS.map((day) => (
            <div className="card" key={day}>
              <div className="card-header">
                <h3 className="card-title">{day}</h3>
                <span className="badge badge-secondary">{byDay[day].length}</span>
              </div>
              {byDay[day].length === 0 ? (
                <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>No classes</p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                  {byDay[day].map((slot) => (
                    <div key={slot._id} className="timetable-entry" style={{ padding: '0.75rem' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <strong>{slot.course?.code}</strong>
                        <span style={{ fontSize: '0.75rem' }}>{slot.startTime} - {slot.endTime}</span>
                      </div>
                      <div style={{ fontSize: '0.85rem', marginTop: '0.2rem' }}>{slot.course?.name}</div>
                      <div style={{ fontSize: '0.75rem', opacity: 0.9, marginTop: '0.3rem' }}>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
                        <Building2 size={13} /> Room {slot.classroom?.roomNumber} · <GraduationCap size={13} /> {slot.teacher?.name}
                      </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Upcoming Extra Classes */}
      <div className="card" style={{ marginTop: '1.5rem' }}>
        <div className="card-header">
          <h2 className="card-title"><Calendar size={18} /> Upcoming Extra Classes ({extraClasses.length})</h2>
        </div>
        {extraClasses.length === 0 ? (
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>No extra classes scheduled.</p>
        ) : (
          <div className="table-wrapper">
            <table className="table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Course</th>
                  <th>Time</th>
                  <th>Room</th>
                  <th>Teacher</th>
                </tr>
              </thead>
              <tbody>
                {extraClasses.map((b) => (
                  <tr key={b._id}>
                    <td><strong>{new Date(b.date).toLocaleDateString()}</strong></td>
                    <td><span className="badge badge-warning">{b.course?.code}</span> {b.course?.name}</td>
                    <td>{b.startTime} – {b.endTime}</td>
                    <td>{b.classroom?.roomNumber || 'TBA'}</td>
                    <td>{b.teacher?.name || 'TBA'}</td>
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
