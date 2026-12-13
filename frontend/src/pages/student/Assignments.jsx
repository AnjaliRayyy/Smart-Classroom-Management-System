import React, { useEffect, useState } from 'react';
import { FileEdit } from 'lucide-react';
import api from '../../api/axios';
import { useAuth } from '../../context/AuthContext';
import LoadingSpinner from '../../components/LoadingSpinner';
import FileUpload from '../../components/FileUpload';
import Modal from '../../components/Modal';
import { toast } from '../../components/Alert';

/**
 * Student Assignments — view assignments, submit file before due date, see grades.
 */
export default function StudentAssignments() {
  const { user } = useAuth();
  const [assignments, setAssignments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitModal, setSubmitModal] = useState(null); // assignment object
  const [file, setFile] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const fetchAssignments = async () => {
    try {
      const cRes = await api.get('/courses');
      const courses = cRes.data.data || [];
      const assignResponses = await Promise.all(
        courses.map((c) => api.get(`/assignments/course/${c._id}`).catch(() => ({ data: { data: [] } })))
      );
      setAssignments(assignResponses.flatMap((r) => r.data.data || []));
    } catch {
      toast('Failed to load assignments.', 'danger');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchAssignments(); }, []);

  const openSubmit = (a) => {
    setSubmitModal(a);
    setFile(null);
  };

  const handleSubmit = async () => {
    if (!file) {
      toast('Please select a file to upload.', 'warning');
      return;
    }
    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      await api.post(`/assignments/${submitModal._id}/submit`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      await fetchAssignments();
      toast('Assignment submitted!', 'success');
      setSubmitModal(null);
    } catch (err) {
      toast(err.response?.data?.message || 'Submission failed.', 'danger');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <LoadingSpinner message="Loading assignments..." />;

  const myId = user?.id || user?._id;

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1 className="page-title"><FileEdit size={24} /> Assignments</h1>
          <p className="page-subtitle">View upcoming assignments, submit work, and check grades</p>
        </div>
      </div>

      {assignments.length === 0 ? (
        <div className="card">
          <div className="empty-state">
            <div className="empty-state-icon"><FileEdit size={36} /></div>
            <h3>No assignments assigned</h3>
          </div>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {assignments.map((a) => {
            const mySub = a.mySubmission || (a.submissions || []).find(
              (s) => (s.student?._id || s.student) === myId
            );
            const pastDue = new Date() > new Date(a.dueDate);

            return (
              <div key={a._id} className="card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '0.75rem' }}>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <h2 className="card-title">{a.title}</h2>
                      <span className="badge badge-primary">{a.course?.code}</span>
                    </div>
                    <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
                      Due: {new Date(a.dueDate).toLocaleString()} · Max Marks: {a.maxMarks}
                    </div>
                  </div>
                  <div>
                    {mySub ? (
                      mySub.graded ? (
                        <span className="badge badge-success">
                          Graded: {mySub.marks} / {a.maxMarks}
                        </span>
                      ) : (
                        <span className="badge badge-secondary">Submitted</span>
                      )
                    ) : pastDue ? (
                      <span className="badge badge-danger">Past Due</span>
                    ) : (
                      <span className="badge badge-warning">Pending</span>
                    )}
                  </div>
                </div>

                {a.description && <p style={{ marginTop: '0.75rem', fontSize: '0.9rem' }}>{a.description}</p>}

                {mySub && (
                  <div style={{ marginTop: '0.85rem', padding: '0.75rem', borderRadius: '8px', background: 'var(--table-stripe)', fontSize: '0.85rem' }}>
                    <div>Submitted on: {new Date(mySub.submittedAt).toLocaleString()}</div>
                    {mySub.graded && mySub.feedback && (
                      <div style={{ marginTop: '0.25rem' }}>
                        <strong>Feedback:</strong> {mySub.feedback}
                      </div>
                    )}
                  </div>
                )}

                {!mySub && (
                  <div style={{ marginTop: '1rem' }}>
                    <button className="btn btn-primary btn-sm" onClick={() => openSubmit(a)}>
                      Submit Assignment
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <Modal
        isOpen={!!submitModal}
        title={`Submit — ${submitModal?.title || ''}`}
        onConfirm={handleSubmit}
        onCancel={() => setSubmitModal(null)}
        confirmLabel="Upload & Submit"
        loading={submitting}
      >
        <FileUpload
          onFileSelect={setFile}
          label="Drop your assignment file here, or click to browse"
        />
      </Modal>
    </div>
  );
}
