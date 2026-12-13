import React, { useEffect, useState } from 'react';
import { KeyRound } from 'lucide-react';
import api from '../../api/axios';
import { useAuth } from '../../context/AuthContext';
import LoadingSpinner from '../../components/LoadingSpinner';
import Alert, { toast } from '../../components/Alert';
import Modal from '../../components/Modal';

/**
 * Teacher RoomBooking — book a free classroom for an extra class.
 */
export default function RoomBooking() {
  const { user } = useAuth();
  const [courses, setCourses] = useState([]);
  const [classrooms, setClassrooms] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [form, setForm] = useState({
    course: '',
    classroom: '',
    date: new Date().toISOString().slice(0, 10),
    startTime: '14:00',
    endTime: '15:00',
  });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [cancelTarget, setCancelTarget] = useState(null);

  const myId = user?.id || user?._id;

  useEffect(() => {
    const fetchAll = async () => {
      try {
        const [cRes, rRes, bRes] = await Promise.all([
          api.get('/courses'),
          api.get('/classrooms'),
          api.get('/bookings'),
        ]);
        const myCourses = (cRes.data.data || []).filter(
          (c) => (c.teacher?._id || c.teacher) === myId
        );
        setCourses(myCourses);
        if (myCourses.length > 0) setForm((f) => ({ ...f, course: myCourses[0]._id }));
        const rooms = rRes.data.data || [];
        setClassrooms(rooms);
        if (rooms.length > 0) setForm((f) => ({ ...f, classroom: rooms[0]._id }));
        setBookings(bRes.data.data || []);
      } catch {
        toast('Failed to load room booking data.', 'danger');
      } finally {
        setLoading(false);
      }
    };
    fetchAll();
  }, [user]);

  const validate = () => {
    const e = {};
    if (!form.course) e.course = 'Select a course';
    if (!form.classroom) e.classroom = 'Select a classroom';
    if (!form.date) e.date = 'Select a date';
    if (!form.startTime) e.startTime = 'Start time required';
    if (!form.endTime) e.endTime = 'End time required';
    else if (form.endTime <= form.startTime) e.endTime = 'End time must be after start time';
    return e;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const e2 = validate();
    if (Object.keys(e2).length) { setErrors(e2); return; }

    setSubmitting(true);
    setServerError('');
    try {
      const { data } = await api.post('/bookings', {
        courseId: form.course,
        classroomId: form.classroom,
        date: form.date,
        startTime: form.startTime,
        endTime: form.endTime,
      });
      setBookings((prev) => [data.data, ...prev]);
      toast('Classroom booked successfully!', 'success');
    } catch (err) {
      const msg = err.response?.data?.message || 'Booking failed (room may be occupied).';
      setServerError(msg);
      toast(msg, 'danger');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancel = async () => {
    try {
      await api.delete(`/bookings/${cancelTarget}`);
      setBookings((prev) => prev.filter((b) => b._id !== cancelTarget));
      toast('Booking cancelled.', 'success');
    } catch {
      toast('Failed to cancel booking.', 'danger');
    } finally {
      setCancelTarget(null);
    }
  };

  if (loading) return <LoadingSpinner message="Loading room bookings..." />;

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1 className="page-title"><KeyRound size={24} /> Extra Classroom Booking</h1>
          <p className="page-subtitle">Reserve a free classroom for extra or make-up classes</p>
        </div>
      </div>

      <div className="grid-2" style={{ alignItems: 'start' }}>
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Book a Classroom</h2>
          </div>
          {serverError && <Alert type="danger" message={serverError} onDismiss={() => setServerError('')} />}
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label">Course</label>
              <select
                className={`form-control${errors.course ? ' is-invalid' : ''}`}
                value={form.course}
                onChange={(e) => { setForm((f) => ({ ...f, course: e.target.value })); setErrors((er) => ({ ...er, course: '' })); }}
              >
                <option value="">— Select Course —</option>
                {courses.map((c) => <option key={c._id} value={c._id}>{c.code} — {c.name}</option>)}
              </select>
              {errors.course && <span className="form-error">{errors.course}</span>}
            </div>

            <div className="form-group">
              <label className="form-label">Classroom</label>
              <select
                className={`form-control${errors.classroom ? ' is-invalid' : ''}`}
                value={form.classroom}
                onChange={(e) => { setForm((f) => ({ ...f, classroom: e.target.value })); setErrors((er) => ({ ...er, classroom: '' })); }}
              >
                <option value="">— Select Classroom —</option>
                {classrooms.map((r) => (
                  <option key={r._id} value={r._id}>
                    {r.roomNumber} (Capacity: {r.capacity})
                  </option>
                ))}
              </select>
              {errors.classroom && <span className="form-error">{errors.classroom}</span>}
            </div>

            <div className="form-group">
              <label className="form-label">Date</label>
              <input
                type="date"
                className={`form-control${errors.date ? ' is-invalid' : ''}`}
                min={new Date().toISOString().slice(0, 10)}
                value={form.date}
                onChange={(e) => { setForm((f) => ({ ...f, date: e.target.value })); setErrors((er) => ({ ...er, date: '' })); }}
              />
              {errors.date && <span className="form-error">{errors.date}</span>}
            </div>

            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Start Time</label>
                <input
                  type="time"
                  className={`form-control${errors.startTime ? ' is-invalid' : ''}`}
                  value={form.startTime}
                  onChange={(e) => { setForm((f) => ({ ...f, startTime: e.target.value })); setErrors((er) => ({ ...er, startTime: '' })); }}
                />
                {errors.startTime && <span className="form-error">{errors.startTime}</span>}
              </div>
              <div className="form-group">
                <label className="form-label">End Time</label>
                <input
                  type="time"
                  className={`form-control${errors.endTime ? ' is-invalid' : ''}`}
                  value={form.endTime}
                  onChange={(e) => { setForm((f) => ({ ...f, endTime: e.target.value })); setErrors((er) => ({ ...er, endTime: '' })); }}
                />
                {errors.endTime && <span className="form-error">{errors.endTime}</span>}
              </div>
            </div>

            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Booking...' : 'Book Classroom'}
            </button>
          </form>
        </div>

        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Upcoming Bookings ({bookings.length})</h2>
          </div>
          {bookings.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state-icon"><KeyRound size={36} /></div>
              <h3>No extra bookings yet</h3>
            </div>
          ) : (
            <div className="table-wrapper">
              <table className="table">
                <thead>
                  <tr>
                    <th>Room</th>
                    <th>Course</th>
                    <th>Date</th>
                    <th>Time</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {bookings.map((b) => (
                    <tr key={b._id}>
                      <td><strong>{b.classroom?.roomNumber || '—'}</strong></td>
                      <td>{b.course?.code || '—'}</td>
                      <td>{new Date(b.date).toLocaleDateString()}</td>
                      <td>{b.startTime} - {b.endTime}</td>
                      <td>
                        {(b.teacher?._id || b.teacher) === myId && (
                          <button className="btn btn-danger btn-sm" onClick={() => setCancelTarget(b._id)}>
                            Cancel
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      <Modal
        isOpen={!!cancelTarget}
        title="Cancel Booking"
        onConfirm={handleCancel}
        onCancel={() => setCancelTarget(null)}
        confirmLabel="Yes, Cancel"
        confirmVariant="btn-danger"
      >
        <p>Are you sure you want to cancel this classroom booking?</p>
      </Modal>
    </div>
  );
}
