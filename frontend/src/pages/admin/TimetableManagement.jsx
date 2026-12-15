import React, { useEffect, useState } from 'react';
import { Calendar, Building2, GraduationCap } from 'lucide-react';
import api from '../../api/axios';
import LoadingSpinner from '../../components/LoadingSpinner';
import Alert, { toast } from '../../components/Alert';
import Modal from '../../components/Modal';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const EMPTY_FORM = { course: '', teacher: '', classroom: '', day: 'Monday', startTime: '09:00', endTime: '10:00' };

/**
 * Admin Timetable Management — create/edit/delete timetable entries + weekly grid view.
 */
export default function TimetableManagement() {
  const [entries, setEntries] = useState([]);
  const [extraBookings, setExtraBookings] = useState([]);
  const [courses, setCourses] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [classrooms, setClassrooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [editing, setEditing] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [viewMode, setViewMode] = useState('grid'); // 'grid' | 'table'

  const fetchAll = async () => {
    try {
      const [tRes, bRes, cRes, uRes, rRes] = await Promise.all([
        api.get('/timetable'),
        api.get('/bookings').catch(() => ({ data: { data: [] } })),
        api.get('/courses'),
        api.get('/users'),
        api.get('/classrooms'),
      ]);
      setEntries(tRes.data.data || []);
      setExtraBookings(bRes.data.data || []);
      setCourses(cRes.data.data || []);
      setTeachers((uRes.data.data || []).filter((u) => u.role === 'teacher' && u.isApproved));
      setClassrooms(rRes.data.data || []);
    } catch {
      toast('Failed to load timetable data.', 'danger');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchAll(); }, []);

  const validate = () => {
    const e = {};
    if (!form.course) e.course = 'Select a course';
    if (!form.teacher) e.teacher = 'Select a teacher';
    if (!form.classroom) e.classroom = 'Select a classroom';
    if (!form.day) e.day = 'Select a day';
    if (!form.startTime) e.startTime = 'Start time required';
    if (!form.endTime) e.endTime = 'End time required';
    else if (form.endTime <= form.startTime) e.endTime = 'End time must be after start time';
    return e;
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((f) => ({ ...f, [name]: value }));
    setErrors((er) => ({ ...er, [name]: '' }));
    setServerError('');

    // Auto-select course's assigned teacher when course changes
    if (name === 'course') {
      const found = courses.find((c) => c._id === value);
      if (found?.teacher?._id) {
        setForm((f) => ({ ...f, course: value, teacher: found.teacher._id }));
      }
    }
  };

  const startAdd = () => {
    setForm(EMPTY_FORM);
    setEditing(null);
    setErrors({});
    setServerError('');
    setShowForm(true);
  };

  const startEdit = (entry) => {
    setForm({
      course: entry.course?._id || entry.course || '',
      teacher: entry.teacher?._id || entry.teacher || '',
      classroom: entry.classroom?._id || entry.classroom || '',
      day: entry.day,
      startTime: entry.startTime,
      endTime: entry.endTime,
    });
    setEditing(entry._id);
    setErrors({});
    setServerError('');
    setShowForm(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const e2 = validate();
    if (Object.keys(e2).length) { setErrors(e2); return; }
    setSubmitting(true);
    setServerError('');
    try {
      const payload = {
        courseId: form.course,
        teacherId: form.teacher,
        classroomId: form.classroom,
        day: form.day,
        startTime: form.startTime,
        endTime: form.endTime,
      };
      if (editing) {
        const { data } = await api.put(`/timetable/${editing}`, payload);
        setEntries((prev) => prev.map((x) => (x._id === editing ? data.data : x)));
        toast('Timetable slot updated!', 'success');
      } else {
        const { data } = await api.post('/timetable', payload);
        setEntries((prev) => [...prev, data.data]);
        toast('Timetable slot added!', 'success');
      }
      setShowForm(false);
    } catch (err) {
      setServerError(err.response?.data?.message || 'Failed to save timetable slot (possible clash).');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    try {
      await api.delete(`/timetable/${deleteTarget}`);
      setEntries((prev) => prev.filter((x) => x._id !== deleteTarget));
      toast('Slot deleted.', 'success');
    } catch {
      toast('Delete failed.', 'danger');
    } finally {
      setDeleteTarget(null);
    }
  };

  if (loading) return <LoadingSpinner message="Loading timetable..." />;

  // Group entries by day sorted by startTime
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
          <h1 className="page-title"><Calendar size={24} /> Timetable Management</h1>
          <p className="page-subtitle">{entries.length} scheduled classes</p>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button
            className={`btn btn-sm ${viewMode === 'grid' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setViewMode('grid')}
          >
            Weekly Grid
          </button>
          <button
            className={`btn btn-sm ${viewMode === 'table' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setViewMode('table')}
          >
            List View
          </button>
          <button className="btn btn-primary" onClick={startAdd}>+ Add Slot</button>
        </div>
      </div>

      {showForm && (
        <div className="card" style={{ marginBottom: '1.5rem' }}>
          <div className="card-header">
            <h2 className="card-title">{editing ? 'Edit Timetable Slot' : 'New Timetable Slot'}</h2>
            <button className="btn-icon" onClick={() => setShowForm(false)}>×</button>
          </div>
          {serverError && <Alert type="danger" message={serverError} onDismiss={() => setServerError('')} />}
          <form onSubmit={handleSubmit}>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Course</label>
                <select name="course" className={`form-control${errors.course ? ' is-invalid' : ''}`} value={form.course} onChange={handleChange}>
                  <option value="">— Select Course —</option>
                  {courses.map((c) => <option key={c._id} value={c._id}>{c.code} - {c.name}</option>)}
                </select>
                {errors.course && <span className="form-error">{errors.course}</span>}
              </div>
              <div className="form-group">
                <label className="form-label">Teacher</label>
                <select name="teacher" className={`form-control${errors.teacher ? ' is-invalid' : ''}`} value={form.teacher} onChange={handleChange}>
                  <option value="">— Select Teacher —</option>
                  {teachers.map((t) => <option key={t._id} value={t._id}>{t.name}</option>)}
                </select>
                {errors.teacher && <span className="form-error">{errors.teacher}</span>}
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Classroom</label>
                <select name="classroom" className={`form-control${errors.classroom ? ' is-invalid' : ''}`} value={form.classroom} onChange={handleChange}>
                  <option value="">— Select Classroom —</option>
                  {classrooms.map((r) => <option key={r._id} value={r._id}>{r.roomNumber} (cap {r.capacity})</option>)}
                </select>
                {errors.classroom && <span className="form-error">{errors.classroom}</span>}
              </div>
              <div className="form-group">
                <label className="form-label">Day</label>
                <select name="day" className={`form-control${errors.day ? ' is-invalid' : ''}`} value={form.day} onChange={handleChange}>
                  {DAYS.map((d) => <option key={d} value={d}>{d}</option>)}
                </select>
                {errors.day && <span className="form-error">{errors.day}</span>}
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Start Time</label>
                <input type="time" name="startTime" className={`form-control${errors.startTime ? ' is-invalid' : ''}`} value={form.startTime} onChange={handleChange} />
                {errors.startTime && <span className="form-error">{errors.startTime}</span>}
              </div>
              <div className="form-group">
                <label className="form-label">End Time</label>
                <input type="time" name="endTime" className={`form-control${errors.endTime ? ' is-invalid' : ''}`} value={form.endTime} onChange={handleChange} />
                {errors.endTime && <span className="form-error">{errors.endTime}</span>}
              </div>
            </div>

            <div style={{ display: 'flex', gap: '0.75rem' }}>
              <button type="submit" className="btn btn-primary" disabled={submitting}>
                {submitting ? 'Saving...' : editing ? 'Update Slot' : 'Create Slot'}
              </button>
              <button type="button" className="btn btn-secondary" onClick={() => setShowForm(false)}>Cancel</button>
            </div>
          </form>
        </div>
      )}

      {viewMode === 'grid' ? (
        <div className="grid-3">
          {DAYS.map((day) => (
            <div className="card" key={day}>
              <div className="card-header">
                <h3 className="card-title">{day}</h3>
                <span className="badge badge-secondary">{byDay[day].length}</span>
              </div>
              {byDay[day].length === 0 ? (
                <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>No classes scheduled</p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                  {byDay[day].map((slot) => (
                    <div key={slot._id} className="timetable-entry" style={{ padding: '0.65rem 0.75rem' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <strong>{slot.course?.code}</strong>
                        <span style={{ fontSize: '0.75rem' }}>{slot.startTime} - {slot.endTime}</span>
                      </div>
                      <div style={{ fontSize: '0.8rem', marginTop: '0.2rem' }}>{slot.course?.name}</div>
                      <div style={{ fontSize: '0.75rem', opacity: 0.9, marginTop: '0.25rem' }}>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
                          <Building2 size={13} /> {slot.classroom?.roomNumber} · <GraduationCap size={13} /> {slot.teacher?.name}
                        </span>
                      </div>
                      <div style={{ display: 'flex', gap: '0.35rem', marginTop: '0.5rem' }}>
                        <button className="btn btn-secondary btn-sm" style={{ padding: '0.15rem 0.5rem', fontSize: '0.7rem' }} onClick={() => startEdit(slot)}>Edit</button>
                        <button className="btn btn-danger btn-sm" style={{ padding: '0.15rem 0.5rem', fontSize: '0.7rem' }} onClick={() => setDeleteTarget(slot._id)}>Delete</button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      ) : (
        <div className="card">
          <div className="table-wrapper">
            <table className="table">
              <thead>
                <tr>
                  <th>Day</th>
                  <th>Time</th>
                  <th>Course</th>
                  <th>Teacher</th>
                  <th>Classroom</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {entries.length === 0 ? (
                  <tr><td colSpan={6} style={{ textAlign: 'center', color: 'var(--text-muted)' }}>No timetable entries</td></tr>
                ) : entries.map((slot) => (
                  <tr key={slot._id}>
                    <td><strong>{slot.day}</strong></td>
                    <td>{slot.startTime} - {slot.endTime}</td>
                    <td>{slot.course?.code} — {slot.course?.name}</td>
                    <td>{slot.teacher?.name || '—'}</td>
                    <td>{slot.classroom?.roomNumber || '—'}</td>
                    <td>
                      <div style={{ display: 'flex', gap: '0.4rem' }}>
                        <button className="btn btn-secondary btn-sm" onClick={() => startEdit(slot)}>Edit</button>
                        <button className="btn btn-danger btn-sm" onClick={() => setDeleteTarget(slot._id)}>Delete</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Extra Class Bookings */}
      <div className="card" style={{ marginTop: '1.5rem' }}>
        <div className="card-header">
          <h2 className="card-title"><Calendar size={18} /> Extra Class Bookings ({extraBookings.length})</h2>
        </div>
        {extraBookings.length === 0 ? (
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>No extra classes booked.</p>
        ) : (
          <div className="table-wrapper">
            <table className="table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Course</th>
                  <th>Teacher</th>
                  <th>Room</th>
                  <th>Time</th>
                </tr>
              </thead>
              <tbody>
                {extraBookings.map((b) => (
                  <tr key={b._id}>
                    <td><strong>{new Date(b.date).toLocaleDateString()}</strong></td>
                    <td><span className="badge badge-warning">{b.course?.code}</span> {b.course?.name}</td>
                    <td>{b.teacher?.name || 'TBA'}</td>
                    <td>{b.classroom?.roomNumber || 'TBA'}</td>
                    <td>{b.startTime} – {b.endTime}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal
        isOpen={!!deleteTarget}
        title="Delete Timetable Slot"
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
        confirmLabel="Delete"
        confirmVariant="btn-danger"
      >
        <p>Are you sure you want to delete this timetable entry?</p>
      </Modal>
    </div>
  );
}
