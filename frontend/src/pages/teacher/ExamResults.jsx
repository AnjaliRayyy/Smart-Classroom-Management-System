import React, { useEffect, useState } from 'react';
import { Trophy, Search } from 'lucide-react';
import api from '../../api/axios';
import { useAuth } from '../../context/AuthContext';
import LoadingSpinner from '../../components/LoadingSpinner';
import { toast } from '../../components/Alert';

/**
 * Teacher ExamResults — enter marks per student for a course exam, and publish results.
 */
export default function ExamResults() {
  const { user } = useAuth();
  const [courses, setCourses] = useState([]);
  const [results, setResults] = useState([]);
  const [selectedCourse, setSelectedCourse] = useState('');
  const [examName, setExamName] = useState('');
  const [maxMarks, setMaxMarks] = useState(100);
  const [marksMap, setMarksMap] = useState({}); // { studentId: number|string }
  const [editingId, setEditingId] = useState(null);
  const [courseFilter, setCourseFilter] = useState('');
  const [examFilter, setExamFilter] = useState('');
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const myId = user?.id || user?._id;

  const fetchAll = async () => {
    try {
      const cRes = await api.get('/courses');
      const myCourses = (cRes.data.data || []).filter(
        (c) => (c.teacher?._id || c.teacher) === myId
      );
      setCourses(myCourses);
      if (myCourses.length > 0 && !selectedCourse) setSelectedCourse(myCourses[0]._id);

      const resResponses = await Promise.all(
        myCourses.map((c) => api.get(`/results/course/${c._id}`).catch(() => ({ data: { data: [] } })))
      );
      setResults(resResponses.flatMap((r) => r.data.data || []));
    } catch {
      toast('Failed to load exam results.', 'danger');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchAll(); }, [user]);

  const currentCourse = courses.find((c) => c._id === selectedCourse);
  const enrolledStudents = currentCourse?.students || [];

  const resetMarksForCourse = (courseId) => {
    const course = courses.find((c) => c._id === courseId);
    const initial = {};
    (course?.students || []).forEach((s) => {
      initial[s._id || s] = '';
    });
    setMarksMap(initial);
  };

  useEffect(() => {
    if (editingId) return;
    resetMarksForCourse(selectedCourse);
  }, [selectedCourse, editingId]);

  const startEdit = (result) => {
    const courseId = typeof result.course === 'object' ? result.course._id : result.course;
    const course = courses.find((c) => c._id === courseId);
    const nextMarks = {};
    (course?.students || []).forEach((s) => {
      nextMarks[s._id || s] = '';
    });
    (result.entries || []).forEach((entry) => {
      const sid = typeof entry.student === 'object' ? entry.student._id : entry.student;
      if (sid) nextMarks[sid] = entry.marks;
    });

    setEditingId(result._id);
    setSelectedCourse(courseId);
    setExamName(result.examName);
    setMaxMarks(result.maxMarks);
    setMarksMap(nextMarks);
    setErrors({});
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const cancelEdit = () => {
    setEditingId(null);
    setExamName('');
    setMaxMarks(100);
    setErrors({});
    resetMarksForCourse(selectedCourse);
  };

  const handleSave = async (e, publishNow = false) => {
    e.preventDefault();
    const e2 = {};
    if (!selectedCourse) e2.course = 'Select a course';
    if (!examName.trim()) e2.examName = 'Exam name is required';
    if (!maxMarks || Number(maxMarks) <= 0) e2.maxMarks = 'Max marks must be positive';
    if (Object.keys(e2).length) { setErrors(e2); return; }

    setSaving(true);
    try {
      const entries = enrolledStudents.map((s) => ({
        student: s._id || s,
        marks: Number(marksMap[s._id || s] || 0),
      }));

      if (editingId) {
        await api.put(`/results/${editingId}`, {
          examName: examName.trim(),
          maxMarks: Number(maxMarks),
          entries,
        });
        if (publishNow) {
          await api.patch(`/results/${editingId}/publish`, { published: true });
        }
        setEditingId(null);
        setMaxMarks(100);
        toast(publishNow ? 'Draft updated & published!' : 'Draft updated!', 'success');
      } else {
        await api.post('/results', {
          courseId: selectedCourse,
          examName: examName.trim(),
          maxMarks: Number(maxMarks),
          entries,
          published: publishNow,
        });
        toast(publishNow ? 'Results saved & published!' : 'Results saved as draft!', 'success');
      }

      await fetchAll();
      setExamName('');
      resetMarksForCourse(selectedCourse);
    } catch (err) {
      toast(err.response?.data?.message || 'Failed to save results.', 'danger');
    } finally {
      setSaving(false);
    }
  };

  const togglePublish = async (result) => {
    try {
      const { data } = await api.patch(`/results/${result._id}/publish`, { published: !result.published });
      setResults((prev) => prev.map((r) => (r._id === result._id ? data.data : r)));
      toast(data.data.published ? 'Results published to students!' : 'Results unpublished.', 'success');
    } catch {
      toast('Failed to update publish status.', 'danger');
    }
  };

  if (loading) return <LoadingSpinner message="Loading exam results..." />;

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1 className="page-title"><Trophy size={24} /> Exam Results</h1>
          <p className="page-subtitle">Enter student marks and publish exam results</p>
        </div>
      </div>

      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div className="card-header">
          <h2 className="card-title">{editingId ? 'Edit Draft Results' : 'Enter Marks'}</h2>
        </div>
        <form onSubmit={(e) => handleSave(e, false)}>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Course</label>
              <select
                className={`form-control${errors.course ? ' is-invalid' : ''}`}
                value={selectedCourse}
                disabled={Boolean(editingId)}
                onChange={(e) => { setSelectedCourse(e.target.value); setErrors((er) => ({ ...er, course: '' })); }}
              >
                <option value="">— Select Course —</option>
                {courses.map((c) => <option key={c._id} value={c._id}>{c.code} — {c.name}</option>)}
              </select>
              {errors.course && <span className="form-error">{errors.course}</span>}
            </div>
            <div className="form-group">
              <label className="form-label">Exam Name</label>
              <input
                className={`form-control${errors.examName ? ' is-invalid' : ''}`}
                value={examName}
                onChange={(e) => { setExamName(e.target.value); setErrors((er) => ({ ...er, examName: '' })); }}
                placeholder="e.g. Midterm Exam"
              />
              {errors.examName && <span className="form-error">{errors.examName}</span>}
            </div>
          </div>

          <div className="form-group" style={{ maxWidth: 220 }}>
            <label className="form-label">Max Marks</label>
            <input
              type="number"
              min="1"
              className={`form-control${errors.maxMarks ? ' is-invalid' : ''}`}
              value={maxMarks}
              onChange={(e) => { setMaxMarks(e.target.value); setErrors((er) => ({ ...er, maxMarks: '' })); }}
            />
            {errors.maxMarks && <span className="form-error">{errors.maxMarks}</span>}
          </div>

          {enrolledStudents.length === 0 ? (
            <p style={{ color: 'var(--text-muted)', marginBottom: '1rem' }}>No students enrolled in this course.</p>
          ) : (
            <div className="table-wrapper" style={{ marginBottom: '1.25rem' }}>
              <table className="table">
                <thead>
                  <tr>
                    <th>Student</th>
                    <th>Email</th>
                    <th style={{ width: 180 }}>Marks ( / {maxMarks})</th>
                  </tr>
                </thead>
                <tbody>
                  {enrolledStudents.map((s) => {
                    const sid = s._id || s;
                    return (
                      <tr key={sid}>
                        <td><strong>{s.name || 'Student'}</strong></td>
                        <td>{s.email || '—'}</td>
                        <td>
                          <input
                            type="number"
                            min="0"
                            max={maxMarks}
                            className="form-control"
                            value={marksMap[sid] ?? ''}
                            onChange={(e) => setMarksMap((m) => ({ ...m, [sid]: e.target.value }))}
                            placeholder="0"
                          />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          <div style={{ display: 'flex', gap: '0.75rem' }}>
            <button type="submit" className="btn btn-secondary" disabled={saving || enrolledStudents.length === 0}>
              {editingId ? 'Update Draft' : 'Save Draft'}
            </button>
            <button
              type="button"
              className="btn btn-primary"
              disabled={saving || enrolledStudents.length === 0}
              onClick={(e) => handleSave(e, true)}
            >
              {editingId ? 'Update & Publish' : 'Save & Publish'}
            </button>
            {editingId && (
              <button type="button" className="btn btn-secondary" disabled={saving} onClick={cancelEdit}>
                Cancel
              </button>
            )}
          </div>
        </form>
      </div>

      {/* Existing Results */}
      {(() => {
        const filteredResults = results.filter((r) => {
          const cid = typeof r.course === 'object' ? r.course?._id : r.course;
          const matchCourse = !courseFilter || cid === courseFilter;
          const matchExam = !examFilter.trim() || (r.examName || '').toLowerCase().includes(examFilter.trim().toLowerCase());
          return matchCourse && matchExam;
        });

        return (
          <div className="card">
            <div className="card-header">
              <h2 className="card-title">Exam Results List ({filteredResults.length})</h2>
            </div>

            <div className="filters">
              <div className="search-bar">
                <Search size={16} />
                <input
                  type="text"
                  placeholder="Filter by exam name..."
                  value={examFilter}
                  onChange={(e) => setExamFilter(e.target.value)}
                />
              </div>
              <select
                className="form-control"
                style={{ width: 'auto' }}
                value={courseFilter}
                onChange={(e) => setCourseFilter(e.target.value)}
              >
                <option value="">All Courses</option>
                {courses.map((c) => (
                  <option key={c._id} value={c._id}>{c.code} — {c.name}</option>
                ))}
              </select>
              {(courseFilter || examFilter) && (
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => { setCourseFilter(''); setExamFilter(''); }}
                >
                  Clear Filters
                </button>
              )}
            </div>

            {filteredResults.length === 0 ? (
              <div className="empty-state">
                <div className="empty-state-icon"><Trophy size={36} /></div>
                <h3>No matching results found</h3>
              </div>
            ) : (
              <div className="table-wrapper">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Course</th>
                      <th>Exam</th>
                      <th>Max Marks</th>
                      <th>Students</th>
                      <th>Status</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredResults.map((r) => (
                  <tr key={r._id}>
                    <td><strong>{r.course?.code}</strong> — {r.course?.name}</td>
                    <td>{r.examName}</td>
                    <td>{r.maxMarks}</td>
                    <td>{r.entries?.length || 0}</td>
                    <td>
                      <span className={`badge ${r.published ? 'badge-success' : 'badge-warning'}`}>
                        {r.published ? 'Published' : 'Draft'}
                      </span>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: '0.5rem' }}>
                        {!r.published && (
                          <button
                            type="button"
                            className="btn btn-sm btn-secondary"
                            onClick={() => startEdit(r)}
                          >
                            Edit
                          </button>
                        )}
                        <button
                          className={`btn btn-sm ${r.published ? 'btn-secondary' : 'btn-success'}`}
                          onClick={() => togglePublish(r)}
                        >
                          {r.published ? 'Unpublish' : 'Publish'}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        );
      })()}
    </div>
  );
}
