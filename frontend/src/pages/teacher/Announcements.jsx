import React, { useEffect, useState } from 'react';
import { Megaphone } from 'lucide-react';
import api from '../../api/axios';
import { useAuth } from '../../context/AuthContext';
import LoadingSpinner from '../../components/LoadingSpinner';
import Modal from '../../components/Modal';
import { toast } from '../../components/Alert';

/**
 * Teacher Announcements — create announcement for a course, view all announcements.
 */
export default function TeacherAnnouncements() {
  const { user } = useAuth();
  const [courses, setCourses] = useState([]);
  const [announcements, setAnnouncements] = useState([]);
  const [form, setForm] = useState({ title: '', message: '', course: '' });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const myId = user?.id || user?._id;

  useEffect(() => {
    const fetchAll = async () => {
      try {
        const [cRes, aRes] = await Promise.all([api.get('/courses'), api.get('/announcements')]);
        const myCourses = (cRes.data.data || []).filter(
          (c) => (c.teacher?._id || c.teacher) === myId
        );
        setCourses(myCourses);
        setAnnouncements(aRes.data.data || []);
      } catch {
        toast('Failed to load announcements.', 'danger');
      } finally {
        setLoading(false);
      }
    };
    fetchAll();
  }, [user]);

  const validate = () => {
    const e = {};
    if (!form.title.trim()) e.title = 'Title is required';
    if (!form.message.trim()) e.message = 'Message is required';
    return e;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const e2 = validate();
    if (Object.keys(e2).length) { setErrors(e2); return; }

    setSubmitting(true);
    try {
      const payload = {
        title: form.title.trim(),
        message: form.message.trim(),
        courseId: form.course || null,
      };
      const { data } = await api.post('/announcements', payload);
      setAnnouncements((prev) => [data.data, ...prev]);
      setForm({ title: '', message: '', course: '' });
      toast('Announcement posted!', 'success');
    } catch (err) {
      toast(err.response?.data?.message || 'Failed to post announcement.', 'danger');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    try {
      await api.delete(`/announcements/${deleteTarget}`);
      setAnnouncements((prev) => prev.filter((a) => a._id !== deleteTarget));
      toast('Announcement deleted.', 'success');
    } catch {
      toast('Delete failed.', 'danger');
    } finally {
      setDeleteTarget(null);
    }
  };

  if (loading) return <LoadingSpinner message="Loading announcements..." />;

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1 className="page-title"><Megaphone size={24} /> Announcements</h1>
          <p className="page-subtitle">Post updates and notices for your students</p>
        </div>
      </div>

      <div className="grid-2" style={{ alignItems: 'start' }}>
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Create Announcement</h2>
          </div>
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label">Course (leave blank for General)</label>
              <select
                className="form-control"
                value={form.course}
                onChange={(e) => setForm((f) => ({ ...f, course: e.target.value }))}
              >
                <option value="">General (All Students)</option>
                {courses.map((c) => <option key={c._id} value={c._id}>{c.code} — {c.name}</option>)}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Title</label>
              <input
                className={`form-control${errors.title ? ' is-invalid' : ''}`}
                value={form.title}
                onChange={(e) => { setForm((f) => ({ ...f, title: e.target.value })); setErrors((er) => ({ ...er, title: '' })); }}
                placeholder="e.g. Midterm Exam Schedule"
              />
              {errors.title && <span className="form-error">{errors.title}</span>}
            </div>

            <div className="form-group">
              <label className="form-label">Message</label>
              <textarea
                className={`form-control${errors.message ? ' is-invalid' : ''}`}
                rows={4}
                value={form.message}
                onChange={(e) => { setForm((f) => ({ ...f, message: e.target.value })); setErrors((er) => ({ ...er, message: '' })); }}
                placeholder="Write your announcement..."
              />
              {errors.message && <span className="form-error">{errors.message}</span>}
            </div>

            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Posting...' : 'Post Announcement'}
            </button>
          </form>
        </div>

        <div className="card">
          <div className="card-header">
            <h2 className="card-title">All Announcements ({announcements.length})</h2>
          </div>
          {announcements.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state-icon"><Megaphone size={36} /></div>
              <h3>No announcements yet</h3>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              {announcements.map((a) => (
                <div key={a._id} style={{ padding: '1rem', borderRadius: '8px', background: 'var(--table-stripe)', border: '1px solid var(--border)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.5rem' }}>
                    <div>
                      <strong>{a.title}</strong>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.15rem' }}>
                        <span className="badge badge-primary" style={{ marginRight: '0.4rem' }}>
                          {a.course ? a.course.code : 'General'}
                        </span>
                        {a.postedBy?.name || 'Staff'} · {new Date(a.createdAt).toLocaleString()}
                      </div>
                    </div>
                    {(a.postedBy?._id || a.postedBy) === myId && (
                      <button className="btn btn-danger btn-sm" onClick={() => setDeleteTarget(a._id)}>Delete</button>
                    )}
                  </div>
                  <p style={{ marginTop: '0.6rem', fontSize: '0.9rem' }}>{a.message}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <Modal
        isOpen={!!deleteTarget}
        title="Delete Announcement"
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
        confirmLabel="Delete"
        confirmVariant="btn-danger"
      >
        <p>Are you sure you want to delete this announcement?</p>
      </Modal>
    </div>
  );
}
