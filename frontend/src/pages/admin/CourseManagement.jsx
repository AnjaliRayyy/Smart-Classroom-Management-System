import React, { useEffect, useState } from 'react';
import { BookOpen } from 'lucide-react';
import api from '../../api/axios';
import LoadingSpinner from '../../components/LoadingSpinner';
import Alert, { toast } from '../../components/Alert';
import Modal from '../../components/Modal';

const EMPTY_FORM = { code: '', name: '', description: '', teacher: '' };

/**
 * Admin Course Management — CRUD for courses, assign students.
 */
export default function CourseManagement() {
  const [courses, setCourses] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [editing, setEditing] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [enrollModal, setEnrollModal] = useState(null); // { courseId, courseStudents }
  const [enrollStudent, setEnrollStudent] = useState('');

  const fetchAll = async () => {
    try {
      const [cRes, uRes] = await Promise.all([api.get('/courses'), api.get('/users')]);
      setCourses(cRes.data.data || []);
      const users = uRes.data.data || [];
      setTeachers(users.filter((u) => u.role === 'teacher' && u.isApproved));
      setStudents(users.filter((u) => u.role === 'student'));
    } catch { toast('Failed to load data.', 'danger'); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchAll(); }, []);

  const validate = () => {
    const e = {};
    if (!form.code.trim()) e.code = 'Course code required';
    if (!form.name.trim()) e.name = 'Course name required';
    if (!form.teacher) e.teacher = 'Please assign a teacher';
    return e;
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((f) => ({ ...f, [name]: value }));
    setErrors((er) => ({ ...er, [name]: '' }));
  };

  const startAdd = () => { setForm(EMPTY_FORM); setEditing(null); setErrors({}); setShowForm(true); };
  const startEdit = (c) => {
    setForm({ code: c.code, name: c.name, description: c.description || '', teacher: c.teacher?._id || '' });
    setEditing(c._id);
    setErrors({});
    setShowForm(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const e2 = validate();
    if (Object.keys(e2).length) { setErrors(e2); return; }
    setSubmitting(true);
    try {
      const payload = {
        code: form.code,
        name: form.name,
        description: form.description,
        teacherId: form.teacher,
      };
      if (editing) {
        await api.put(`/courses/${editing}`, payload);
        toast('Course updated!', 'success');
      } else {
        await api.post('/courses', payload);
        toast('Course created!', 'success');
      }
      await fetchAll();
      setShowForm(false);
    } catch (err) {
      toast(err.response?.data?.message || 'Save failed.', 'danger');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    try {
      await api.delete(`/courses/${deleteTarget}`);
      setCourses((cs) => cs.filter((c) => c._id !== deleteTarget));
      toast('Course deleted.', 'success');
    } catch { toast('Delete failed.', 'danger'); }
    finally { setDeleteTarget(null); }
  };

  const openEnroll = (course) => {
    setEnrollModal({ courseId: course._id, courseStudents: course.students?.map((s) => s._id || s) || [] });
    setEnrollStudent('');
  };

  const handleEnroll = async () => {
    if (!enrollStudent) return;
    try {
      await api.post('/users/enroll', { studentId: enrollStudent, courseId: enrollModal.courseId });
      await fetchAll();
      toast('Student enrolled!', 'success');
      setEnrollModal(null);
    } catch (err) { toast(err.response?.data?.message || 'Enroll failed.', 'danger'); }
  };

  if (loading) return <LoadingSpinner message="Loading courses..." />;

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1 className="page-title"><BookOpen size={24} /> Course Management</h1>
          <p className="page-subtitle">{courses.length} courses</p>
        </div>
        <button className="btn btn-primary" onClick={startAdd}>+ Add Course</button>
      </div>

      {/* Form */}
      {showForm && (
        <div className="card" style={{ marginBottom: '1.5rem' }}>
          <div className="card-header">
            <h2 className="card-title">{editing ? 'Edit Course' : 'New Course'}</h2>
            <button className="btn-icon" onClick={() => setShowForm(false)}>×</button>
          </div>
          <form onSubmit={handleSubmit}>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Course Code</label>
                <input name="code" className={`form-control${errors.code ? ' is-invalid' : ''}`}
                  value={form.code} onChange={handleChange} placeholder="e.g. CS101" />
                {errors.code && <span className="form-error">{errors.code}</span>}
              </div>
              <div className="form-group">
                <label className="form-label">Course Name</label>
                <input name="name" className={`form-control${errors.name ? ' is-invalid' : ''}`}
                  value={form.name} onChange={handleChange} placeholder="e.g. Introduction to CS" />
                {errors.name && <span className="form-error">{errors.name}</span>}
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Teacher</label>
              <select name="teacher" className={`form-control${errors.teacher ? ' is-invalid' : ''}`}
                value={form.teacher} onChange={handleChange}>
                <option value="">— Select Teacher —</option>
                {teachers.map((t) => <option key={t._id} value={t._id}>{t.name} ({t.email})</option>)}
              </select>
              {errors.teacher && <span className="form-error">{errors.teacher}</span>}
            </div>
            <div className="form-group">
              <label className="form-label">Description</label>
              <textarea name="description" className="form-control" value={form.description} onChange={handleChange} placeholder="Optional description" />
            </div>
            <div style={{ display: 'flex', gap: '0.75rem' }}>
              <button type="submit" className="btn btn-primary" disabled={submitting}>
                {submitting ? 'Saving...' : editing ? 'Update Course' : 'Create Course'}
              </button>
              <button type="button" className="btn btn-secondary" onClick={() => setShowForm(false)}>Cancel</button>
            </div>
          </form>
        </div>
      )}

      {/* Table */}
      <div className="card">
        <div className="table-wrapper">
          <table className="table">
            <thead>
              <tr><th>Code</th><th>Name</th><th>Teacher</th><th>Students</th><th>Description</th><th>Actions</th></tr>
            </thead>
            <tbody>
              {courses.length === 0 ? (
                <tr><td colSpan={6} style={{ textAlign: 'center', color: 'var(--text-muted)' }}>No courses yet</td></tr>
              ) : courses.map((c) => (
                <tr key={c._id}>
                  <td><strong>{c.code}</strong></td>
                  <td>{c.name}</td>
                  <td>{c.teacher?.name || '—'}</td>
                  <td><span className="badge badge-secondary">{c.students?.length || 0}</span></td>
                  <td style={{ maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{c.description || '—'}</td>
                  <td>
                    <div style={{ display: 'flex', gap: '0.4rem' }}>
                      <button className="btn btn-secondary btn-sm" onClick={() => startEdit(c)}>Edit</button>
                      <button className="btn btn-secondary btn-sm" onClick={() => openEnroll(c)}>Enroll</button>
                      <button className="btn btn-danger btn-sm" onClick={() => setDeleteTarget(c._id)}>Delete</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Delete modal */}
      <Modal
        isOpen={!!deleteTarget}
        title="Delete Course"
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
        confirmLabel="Delete"
        confirmVariant="btn-danger"
      >
        <p>Are you sure you want to delete this course? This action cannot be undone.</p>
      </Modal>

      {/* Enroll modal */}
      <Modal
        isOpen={!!enrollModal}
        title="Enroll Student"
        onConfirm={handleEnroll}
        onCancel={() => setEnrollModal(null)}
        confirmLabel="Enroll"
      >
        <div className="form-group">
          <label className="form-label">Select Student</label>
          <select className="form-control" value={enrollStudent} onChange={(e) => setEnrollStudent(e.target.value)}>
            <option value="">— Choose Student —</option>
            {students
              .filter((s) => !enrollModal?.courseStudents.includes(s._id))
              .map((s) => <option key={s._id} value={s._id}>{s.name} ({s.email})</option>)
            }
          </select>
        </div>
      </Modal>
    </div>
  );
}
