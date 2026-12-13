import React, { useEffect, useState } from 'react';
import { FileEdit } from 'lucide-react';
import api from '../../api/axios';
import { useAuth } from '../../context/AuthContext';
import LoadingSpinner from '../../components/LoadingSpinner';
import Modal from '../../components/Modal';
import { toast } from '../../components/Alert';

const EMPTY_FORM = { course: '', title: '', description: '', dueDate: '', maxMarks: 100 };

/**
 * Teacher Assignments — create assignments, view student submissions, and grade them.
 */
export default function TeacherAssignments() {
  const { user } = useAuth();
  const [courses, setCourses] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [selectedAssignment, setSelectedAssignment] = useState(null);
  const [gradeModal, setGradeModal] = useState(null); // { assignmentId, submission }
  const [gradeForm, setGradeForm] = useState({ marks: '', feedback: '' });
  const [grading, setGrading] = useState(false);

  const myId = user?.id || user?._id;

  const fetchAll = async () => {
    try {
      const cRes = await api.get('/courses');
      const myCourses = (cRes.data.data || []).filter(
        (c) => (c.teacher?._id || c.teacher) === myId
      );
      setCourses(myCourses);
      if (myCourses.length > 0 && !form.course) {
        setForm((f) => ({ ...f, course: myCourses[0]._id }));
      }
      const assignResponses = await Promise.all(
        myCourses.map((c) => api.get(`/assignments/course/${c._id}`).catch(() => ({ data: { data: [] } })))
      );
      const allAssignments = assignResponses.flatMap((r) => r.data.data || []);
      setAssignments(allAssignments);
      if (selectedAssignment) {
        const refreshed = allAssignments.find((a) => a._id === selectedAssignment._id);
        setSelectedAssignment(refreshed || null);
      }
    } catch {
      toast('Failed to load assignments.', 'danger');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchAll(); }, [user]);

  const validate = () => {
    const e = {};
    if (!form.course) e.course = 'Select a course';
    if (!form.title.trim()) e.title = 'Title is required';
    if (!form.dueDate) e.dueDate = 'Due date is required';
    if (!form.maxMarks || Number(form.maxMarks) <= 0) e.maxMarks = 'Max marks must be positive';
    return e;
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    const e2 = validate();
    if (Object.keys(e2).length) { setErrors(e2); return; }

    setSubmitting(true);
    try {
      await api.post('/assignments', {
        courseId: form.course,
        title: form.title,
        description: form.description,
        dueDate: form.dueDate,
        maxMarks: Number(form.maxMarks),
      });
      await fetchAll();
      setForm((f) => ({ ...EMPTY_FORM, course: f.course }));
      toast('Assignment created!', 'success');
    } catch (err) {
      toast(err.response?.data?.message || 'Failed to create assignment.', 'danger');
    } finally {
      setSubmitting(false);
    }
  };

  const openGrade = (assignment, sub) => {
    setGradeModal({ assignment, submission: sub });
    setGradeForm({
      marks: sub.marks !== undefined && sub.marks !== null ? String(sub.marks) : '',
      feedback: sub.feedback || '',
    });
  };

  const handleGrade = async () => {
    if (gradeForm.marks === '' || Number(gradeForm.marks) < 0) {
      toast('Please enter valid marks.', 'warning');
      return;
    }
    setGrading(true);
    try {
      const { assignment, submission } = gradeModal;
      const studentId = submission.student?._id || submission.student;
      await api.patch(
        `/assignments/${assignment._id}/grade/${studentId}`,
        { marks: Number(gradeForm.marks), feedback: gradeForm.feedback }
      );
      await fetchAll();
      toast('Submission graded!', 'success');
      setGradeModal(null);
    } catch (err) {
      toast(err.response?.data?.message || 'Grading failed.', 'danger');
    } finally {
      setGrading(false);
    }
  };

  if (loading) return <LoadingSpinner message="Loading assignments..." />;

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1 className="page-title"><FileEdit size={24} /> Assignments</h1>
          <p className="page-subtitle">Create assignments and grade student submissions</p>
        </div>
      </div>

      <div className="grid-2" style={{ alignItems: 'start' }}>
        {/* Create Assignment */}
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Create Assignment</h2>
          </div>
          <form onSubmit={handleCreate}>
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
              <label className="form-label">Title</label>
              <input
                className={`form-control${errors.title ? ' is-invalid' : ''}`}
                value={form.title}
                onChange={(e) => { setForm((f) => ({ ...f, title: e.target.value })); setErrors((er) => ({ ...er, title: '' })); }}
                placeholder="e.g. Lab 2: Binary Trees"
              />
              {errors.title && <span className="form-error">{errors.title}</span>}
            </div>

            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Due Date</label>
                <input
                  type="datetime-local"
                  className={`form-control${errors.dueDate ? ' is-invalid' : ''}`}
                  value={form.dueDate}
                  onChange={(e) => { setForm((f) => ({ ...f, dueDate: e.target.value })); setErrors((er) => ({ ...er, dueDate: '' })); }}
                />
                {errors.dueDate && <span className="form-error">{errors.dueDate}</span>}
              </div>
              <div className="form-group">
                <label className="form-label">Max Marks</label>
                <input
                  type="number"
                  min="1"
                  className={`form-control${errors.maxMarks ? ' is-invalid' : ''}`}
                  value={form.maxMarks}
                  onChange={(e) => { setForm((f) => ({ ...f, maxMarks: e.target.value })); setErrors((er) => ({ ...er, maxMarks: '' })); }}
                />
                {errors.maxMarks && <span className="form-error">{errors.maxMarks}</span>}
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Description</label>
              <textarea
                className="form-control"
                value={form.description}
                onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                placeholder="Instructions..."
              />
            </div>

            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Creating...' : 'Create Assignment'}
            </button>
          </form>
        </div>

        {/* Assignment List */}
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">My Assignments ({assignments.length})</h2>
          </div>
          {assignments.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state-icon"><FileEdit size={36} /></div>
              <h3>No assignments created yet</h3>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {assignments.map((a) => (
                <div key={a._id} style={{ padding: '0.9rem', borderRadius: '8px', background: 'var(--table-stripe)', border: '1px solid var(--border)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <strong>{a.title}</strong>
                    <span className="badge badge-primary">{a.course?.code}</span>
                  </div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
                    Due: {new Date(a.dueDate).toLocaleString()} · Max: {a.maxMarks} marks
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '0.6rem' }}>
                    <span className="badge badge-secondary">{a.submissions?.length || 0} submissions</span>
                    <button
                      className="btn btn-secondary btn-sm"
                      onClick={() => setSelectedAssignment(selectedAssignment?._id === a._id ? null : a)}
                    >
                      {selectedAssignment?._id === a._id ? 'Hide Submissions' : 'View Submissions'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Submissions Panel */}
      {selectedAssignment && (
        <div className="card" style={{ marginTop: '1.5rem' }}>
          <div className="card-header">
            <h2 className="card-title">Submissions — {selectedAssignment.title}</h2>
            <button className="btn-icon" onClick={() => setSelectedAssignment(null)}>×</button>
          </div>
          {!selectedAssignment.submissions?.length ? (
            <p style={{ color: 'var(--text-muted)' }}>No submissions yet.</p>
          ) : (
            <div className="table-wrapper">
              <table className="table">
                <thead>
                  <tr>
                    <th>Student</th>
                    <th>Submitted At</th>
                    <th>Status</th>
                    <th>Marks</th>
                    <th>Feedback</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {selectedAssignment.submissions.map((sub) => {
                    const isLate = new Date(sub.submittedAt) > new Date(selectedAssignment.dueDate);
                    return (
                      <tr key={sub._id}>
                        <td><strong>{sub.student?.name || 'Student'}</strong></td>
                        <td>{new Date(sub.submittedAt).toLocaleString()}</td>
                        <td>
                          {isLate ? (
                            <span className="badge badge-warning">Late</span>
                          ) : (
                            <span className="badge badge-success">On Time</span>
                          )}
                        </td>
                        <td>
                          {sub.graded ? (
                            <strong>{sub.marks} / {selectedAssignment.maxMarks}</strong>
                          ) : (
                            <span style={{ color: 'var(--text-muted)' }}>Pending</span>
                          )}
                        </td>
                        <td>{sub.feedback || '—'}</td>
                        <td>
                          <div style={{ display: 'flex', gap: '0.4rem' }}>
                            {sub.file && (
                              <a
                                href={`/api/assignments/${selectedAssignment._id}/submissions/${sub._id}/download`}
                                target="_blank"
                                rel="noreferrer"
                                className="btn btn-secondary btn-sm"
                              >
                                File
                              </a>
                            )}
                            <button className="btn btn-primary btn-sm" onClick={() => openGrade(selectedAssignment, sub)}>
                              {sub.graded ? 'Update Grade' : 'Grade'}
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Grade Modal */}
      <Modal
        isOpen={!!gradeModal}
        title={`Grade Submission — ${gradeModal?.submission?.student?.name || ''}`}
        onConfirm={handleGrade}
        onCancel={() => setGradeModal(null)}
        confirmLabel="Save Grade"
        loading={grading}
      >
        <div className="form-group">
          <label className="form-label">Marks (out of {gradeModal?.assignment?.maxMarks})</label>
          <input
            type="number"
            min="0"
            max={gradeModal?.assignment?.maxMarks}
            className="form-control"
            value={gradeForm.marks}
            onChange={(e) => setGradeForm((f) => ({ ...f, marks: e.target.value }))}
          />
        </div>
        <div className="form-group">
          <label className="form-label">Feedback</label>
          <textarea
            className="form-control"
            value={gradeForm.feedback}
            onChange={(e) => setGradeForm((f) => ({ ...f, feedback: e.target.value }))}
            placeholder="Optional feedback..."
          />
        </div>
      </Modal>
    </div>
  );
}
