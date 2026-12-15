import React, { useEffect, useState } from 'react';
import { CheckSquare, Users, Calendar } from 'lucide-react';
import api from '../../api/axios';
import { useAuth } from '../../context/AuthContext';
import LoadingSpinner from '../../components/LoadingSpinner';
import Alert, { toast } from '../../components/Alert';

const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

function getLocalWeekday(dateStr) {
  if (!dateStr) return '';
  const [y, m, d] = dateStr.slice(0, 10).split('-').map(Number);
  return DAY_NAMES[new Date(y, m - 1, d).getDay()];
}

/**
 * Teacher AttendanceMark — select course, regular timetable slot or extra booking, valid date, mark P/A.
 */
export default function AttendanceMark() {
  const { user } = useAuth();
  const [courses, setCourses] = useState([]);
  const [timetableSlots, setTimetableSlots] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [selectedCourseId, setSelectedCourseId] = useState('');
  const [sessionType, setSessionType] = useState('regular'); // 'regular' | 'extra'
  const [selectedSlotId, setSelectedSlotId] = useState('');
  const [selectedBookingId, setSelectedBookingId] = useState('');
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [students, setStudents] = useState([]);
  const [records, setRecords] = useState({}); // { studentId: 'Present' | 'Absent' }
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchData = async () => {
      try {
        const myId = user?.id || user?._id;
        const [cRes, tRes, bRes] = await Promise.all([
          api.get('/courses'),
          api.get('/timetable'),
          api.get('/bookings').catch(() => ({ data: { data: [] } })),
        ]);
        const myCourses = (cRes.data.data || []).filter(
          (c) => (c.teacher?._id || c.teacher) === myId
        );
        const mySlots = (tRes.data.data || []).filter(
          (s) => (s.teacher?._id || s.teacher) === myId
        );
        setCourses(myCourses);
        setTimetableSlots(mySlots);
        setBookings(bRes.data.data || []);
        if (myCourses.length > 0) {
          setSelectedCourseId(myCourses[0]._id);
        }
      } catch {
        toast('Failed to load courses and timetable.', 'danger');
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [user]);

  const courseSlots = timetableSlots.filter(
    (s) => (s.course?._id || s.course) === selectedCourseId
  );
  const courseBookings = bookings.filter(
    (b) => (b.course?._id || b.course) === selectedCourseId
  );

  useEffect(() => {
    if (!selectedCourseId) {
      setStudents([]);
      setRecords({});
      setSelectedSlotId('');
      setSelectedBookingId('');
      return;
    }
    const course = courses.find((c) => c._id === selectedCourseId);
    const enrolled = course?.students || [];
    setStudents(enrolled);
    const initial = {};
    enrolled.forEach((s) => {
      initial[s._id || s] = 'Present';
    });
    setRecords(initial);

    const matchingSlots = timetableSlots.filter(
      (s) => (s.course?._id || s.course) === selectedCourseId
    );
    setSelectedSlotId(matchingSlots.length > 0 ? matchingSlots[0]._id : '');

    const matchingBookings = bookings.filter(
      (b) => (b.course?._id || b.course) === selectedCourseId
    );
    setSelectedBookingId(matchingBookings.length > 0 ? matchingBookings[0]._id : '');
  }, [selectedCourseId, courses, timetableSlots, bookings]);

  // Auto-sync date when picking an extra-session booking
  useEffect(() => {
    if (sessionType === 'extra' && selectedBookingId) {
      const b = courseBookings.find((item) => item._id === selectedBookingId);
      if (b?.date) {
        setDate(new Date(b.date).toISOString().slice(0, 10));
      }
    }
  }, [sessionType, selectedBookingId]);

  const selectedSlot = courseSlots.find((s) => s._id === selectedSlotId);
  const selectedBooking = courseBookings.find((b) => b._id === selectedBookingId);
  const selectedWeekday = getLocalWeekday(date);
  const todayStr = new Date().toISOString().slice(0, 10);

  // Compute live date validation message
  let dateValidationError = '';
  if (date > todayStr) {
    dateValidationError = 'Cannot mark attendance for a future date.';
  } else if (sessionType === 'regular' && selectedSlot && selectedWeekday !== selectedSlot.day) {
    dateValidationError = `Selected date is ${selectedWeekday}, but this slot is scheduled on ${selectedSlot.day}. Pick a ${selectedSlot.day} or switch to Extra Session.`;
  } else if (sessionType === 'extra' && selectedBooking) {
    const bookingYmd = new Date(selectedBooking.date).toISOString().slice(0, 10);
    if (date !== bookingYmd) {
      dateValidationError = `This extra session is booked for ${bookingYmd}.`;
    }
  }

  const toggleStatus = (studentId, status) => {
    setRecords((prev) => ({ ...prev, [studentId]: status }));
  };

  const markAll = (status) => {
    const next = {};
    students.forEach((s) => {
      next[s._id || s] = status;
    });
    setRecords(next);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!selectedCourseId) {
      setError('Please select a course.');
      return;
    }
    if (sessionType === 'regular' && !selectedSlotId) {
      setError('Please select a timetable slot for this course.');
      return;
    }
    if (sessionType === 'extra' && !selectedBookingId) {
      setError('Please select an extra classroom booking for this course.');
      return;
    }
    if (!date) {
      setError('Please select a date.');
      return;
    }
    if (dateValidationError) {
      setError(dateValidationError);
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        ...(sessionType === 'regular'
          ? { timetableSlotId: selectedSlotId }
          : { bookingId: selectedBookingId }),
        sessionDate: date,
        records: Object.entries(records).map(([student, status]) => ({ student, status })),
      };
      await api.post('/attendance', payload);
      toast('Attendance marked successfully!', 'success');
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to submit attendance.';
      setError(msg);
      toast(msg, 'danger');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <LoadingSpinner message="Loading courses..." />;

  const presentCount = Object.values(records).filter((v) => v === 'Present').length;
  const scheduledDays = [...new Set(courseSlots.map((s) => s.day))];

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1 className="page-title"><CheckSquare size={24} /> Mark Attendance</h1>
          <p className="page-subtitle">Record student attendance for a scheduled class or booked extra session</p>
        </div>
      </div>

      {error && <Alert type="danger" message={error} onDismiss={() => setError('')} />}

      <div className="card">
        <form onSubmit={handleSubmit}>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Course</label>
              <select
                className="form-control"
                value={selectedCourseId}
                onChange={(e) => { setSelectedCourseId(e.target.value); setError(''); }}
              >
                <option value="">— Select Course —</option>
                {courses.map((c) => (
                  <option key={c._id} value={c._id}>{c.code} — {c.name}</option>
                ))}
              </select>
              {scheduledDays.length > 0 && (
                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '0.35rem', display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
                  <Calendar size={13} /> Scheduled on: <strong>{scheduledDays.join(', ')}</strong>
                </div>
              )}
            </div>

            <div className="form-group">
              <label className="form-label">Session Type</label>
              <select
                className="form-control"
                value={sessionType}
                onChange={(e) => { setSessionType(e.target.value); setError(''); }}
              >
                <option value="regular">Scheduled Class (Timetable)</option>
                <option value="extra">Extra Session (Room Booking)</option>
              </select>
            </div>
          </div>

          <div className="form-row">
            {sessionType === 'regular' ? (
              <div className="form-group">
                <label className="form-label">Timetable Slot</label>
                <select
                  className="form-control"
                  value={selectedSlotId}
                  onChange={(e) => { setSelectedSlotId(e.target.value); setError(''); }}
                >
                  <option value="">— Select Timetable Slot —</option>
                  {courseSlots.map((slot) => (
                    <option key={slot._id} value={slot._id}>
                      {slot.day} · {slot.startTime} - {slot.endTime} (Room {slot.classroom?.roomNumber || 'TBA'})
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              <div className="form-group">
                <label className="form-label">Extra Session Booking</label>
                <select
                  className="form-control"
                  value={selectedBookingId}
                  onChange={(e) => { setSelectedBookingId(e.target.value); setError(''); }}
                >
                  <option value="">— Select Extra Session Booking —</option>
                  {courseBookings.map((b) => (
                    <option key={b._id} value={b._id}>
                      {new Date(b.date).toISOString().slice(0, 10)} · {b.startTime} - {b.endTime} (Room {b.classroom?.roomNumber || 'TBA'})
                    </option>
                  ))}
                </select>
                {courseBookings.length === 0 && (
                  <span className="form-error">No extra classroom bookings found for this course. Book one under Room Booking first.</span>
                )}
              </div>
            )}

            <div className="form-group">
              <label className="form-label">Session Date ({selectedWeekday || '—'})</label>
              <input
                type="date"
                className={`form-control${dateValidationError ? ' is-invalid' : ''}`}
                value={date}
                max={todayStr}
                onChange={(e) => { setDate(e.target.value); setError(''); }}
              />
              {dateValidationError && <span className="form-error">{dateValidationError}</span>}
            </div>
          </div>

          {students.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state-icon"><Users size={36} /></div>
              <h3>No students enrolled</h3>
              <p>Select a course with enrolled students to mark attendance.</p>
            </div>
          ) : (
            <>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap', gap: '0.5rem' }}>
                <span style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>
                  Present: <strong>{presentCount}</strong> / {students.length}
                </span>
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <button type="button" className="btn btn-success btn-sm" onClick={() => markAll('Present')}>Mark All Present</button>
                  <button type="button" className="btn btn-danger btn-sm" onClick={() => markAll('Absent')}>Mark All Absent</button>
                </div>
              </div>

              <div className="table-wrapper" style={{ marginBottom: '1.5rem' }}>
                <table className="table">
                  <thead>
                    <tr>
                      <th>#</th>
                      <th>Roll Number</th>
                      <th>Student Name</th>
                      <th>Email</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {students.map((s, idx) => {
                      const sid = s._id || s;
                      const status = records[sid] || 'Present';
                      return (
                        <tr key={sid}>
                          <td>{idx + 1}</td>
                          <td>{s.rollNumber || '—'}</td>
                          <td><strong>{s.name || 'Student'}</strong></td>
                          <td>{s.email || '—'}</td>
                          <td>
                            <div style={{ display: 'flex', gap: '0.5rem' }}>
                              <button
                                type="button"
                                className={`btn btn-sm ${status === 'Present' ? 'btn-success' : 'btn-secondary'}`}
                                onClick={() => toggleStatus(sid, 'Present')}
                              >
                                Present
                              </button>
                              <button
                                type="button"
                                className={`btn btn-sm ${status === 'Absent' ? 'btn-danger' : 'btn-secondary'}`}
                                onClick={() => toggleStatus(sid, 'Absent')}
                              >
                                Absent
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <button type="submit" className="btn btn-primary" disabled={submitting || Boolean(dateValidationError)}>
                {submitting ? 'Submitting...' : 'Submit Attendance'}
              </button>
            </>
          )}
        </form>
      </div>
    </div>
  );
}
