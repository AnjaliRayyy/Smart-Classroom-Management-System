import React, { useEffect, useState } from 'react';
import { FileText, Download } from 'lucide-react';
import api from '../../api/axios';
import { useAuth } from '../../context/AuthContext';
import LoadingSpinner from '../../components/LoadingSpinner';
import FileUpload from '../../components/FileUpload';
import Modal from '../../components/Modal';
import { toast } from '../../components/Alert';

/**
 * Teacher StudyMaterial — upload materials, list existing, delete own.
 */
export default function StudyMaterial() {
  const { user } = useAuth();
  const [courses, setCourses] = useState([]);
  const [materials, setMaterials] = useState([]);
  const [selectedCourse, setSelectedCourse] = useState('');
  const [title, setTitle] = useState('');
  const [file, setFile] = useState(null);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const myId = user?.id || user?._id;

  const fetchAll = async () => {
    try {
      const cRes = await api.get('/courses');
      const myCourses = (cRes.data.data || []).filter(
        (c) => (c.teacher?._id || c.teacher) === myId
      );
      setCourses(myCourses);
      if (myCourses.length > 0 && !selectedCourse) {
        setSelectedCourse(myCourses[0]._id);
      }
      const matResponses = await Promise.all(
        myCourses.map((c) => api.get(`/materials/course/${c._id}`).catch(() => ({ data: { data: [] } })))
      );
      const allMaterials = matResponses.flatMap((r) => r.data.data || []);
      setMaterials(allMaterials);
    } catch {
      toast('Failed to load study materials.', 'danger');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchAll(); }, [user]);

  const handleUpload = async (e) => {
    e.preventDefault();
    const e2 = {};
    if (!selectedCourse) e2.course = 'Select a course';
    if (!title.trim()) e2.title = 'Title is required';
    if (!file) e2.file = 'Please select a file';
    if (Object.keys(e2).length) { setErrors(e2); return; }

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('courseId', selectedCourse);
      formData.append('title', title.trim());
      formData.append('file', file);

      await api.post('/materials', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      await fetchAll();
      setTitle('');
      setFile(null);
      toast('Material uploaded successfully!', 'success');
    } catch (err) {
      toast(err.response?.data?.message || 'Upload failed.', 'danger');
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async () => {
    try {
      await api.delete(`/materials/${deleteTarget}`);
      setMaterials((prev) => prev.filter((m) => m._id !== deleteTarget));
      toast('Material deleted.', 'success');
    } catch {
      toast('Delete failed.', 'danger');
    } finally {
      setDeleteTarget(null);
    }
  };

  if (loading) return <LoadingSpinner message="Loading materials..." />;

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1 className="page-title"><FileText size={24} /> Study Materials</h1>
          <p className="page-subtitle">Upload lecture notes, slides, and resources</p>
        </div>
      </div>

      <div className="grid-2" style={{ alignItems: 'start' }}>
        {/* Upload Form */}
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Upload New Material</h2>
          </div>
          <form onSubmit={handleUpload}>
            <div className="form-group">
              <label className="form-label">Course</label>
              <select
                className={`form-control${errors.course ? ' is-invalid' : ''}`}
                value={selectedCourse}
                onChange={(e) => { setSelectedCourse(e.target.value); setErrors((er) => ({ ...er, course: '' })); }}
              >
                <option value="">— Select Course —</option>
                {courses.map((c) => <option key={c._id} value={c._id}>{c.code} — {c.name}</option>)}
              </select>
              {errors.course && <span className="form-error">{errors.course}</span>}
            </div>

            <div className="form-group">
              <label className="form-label">Material Title</label>
              <input
                className={`form-control${errors.title ? ' is-invalid' : ''}`}
                value={title}
                onChange={(e) => { setTitle(e.target.value); setErrors((er) => ({ ...er, title: '' })); }}
                placeholder="e.g. Week 3 Lecture Slides"
              />
              {errors.title && <span className="form-error">{errors.title}</span>}
            </div>

            <div className="form-group">
              <label className="form-label">File</label>
              <FileUpload onFileSelect={(f) => { setFile(f); setErrors((er) => ({ ...er, file: '' })); }} />
              {errors.file && <span className="form-error">{errors.file}</span>}
            </div>

            <button type="submit" className="btn btn-primary" disabled={uploading}>
              {uploading ? 'Uploading...' : 'Upload Material'}
            </button>
          </form>
        </div>

        {/* Existing Materials */}
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Uploaded Materials ({materials.length})</h2>
          </div>
          {materials.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state-icon"><FileText size={36} /></div>
              <h3>No materials uploaded yet</h3>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {materials.map((m) => (
                <div key={m._id} style={{ padding: '0.85rem', borderRadius: '8px', background: 'var(--table-stripe)', border: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem' }}>
                  <div>
                    <strong>{m.title}</strong>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                      {m.course?.code} · {m.originalName || m.filename}
                    </div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                      {new Date(m.uploadedAt || m.createdAt).toLocaleDateString()}
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: '0.4rem' }}>
                    <a
                      href={m.fileUrl || m.downloadUrl || `/api/materials/${m._id}/download`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn btn-secondary btn-sm"
                    >
                      <Download size={14} /> Download
                    </a>
                    {(m.uploadedBy?._id || m.uploadedBy) === myId && (
                      <button className="btn btn-danger btn-sm" onClick={() => setDeleteTarget(m._id)}>
                        Delete
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <Modal
        isOpen={!!deleteTarget}
        title="Delete Material"
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
        confirmLabel="Delete"
        confirmVariant="btn-danger"
      >
        <p>Are you sure you want to delete this study material?</p>
      </Modal>
    </div>
  );
}
