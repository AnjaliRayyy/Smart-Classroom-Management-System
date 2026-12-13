import React, { useEffect, useState } from 'react';
import { Megaphone } from 'lucide-react';
import api from '../../api/axios';
import LoadingSpinner from '../../components/LoadingSpinner';
import { toast } from '../../components/Alert';

/**
 * Student Announcements — view all announcements relevant to the student.
 */
export default function StudentAnnouncements() {
  const [announcements, setAnnouncements] = useState([]);
  const [filter, setFilter] = useState('all'); // 'all' | 'general' | 'course'
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAnnouncements = async () => {
      try {
        const { data } = await api.get('/announcements');
        setAnnouncements(data.data || []);
      } catch {
        toast('Failed to load announcements.', 'danger');
      } finally {
        setLoading(false);
      }
    };
    fetchAnnouncements();
  }, []);

  if (loading) return <LoadingSpinner message="Loading announcements..." />;

  const filtered = announcements.filter((a) => {
    if (filter === 'general') return !a.course;
    if (filter === 'course') return !!a.course;
    return true;
  });

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1 className="page-title"><Megaphone size={24} /> Announcements</h1>
          <p className="page-subtitle">Stay updated with course and campus notices</p>
        </div>
        <div style={{ display: 'flex', gap: '0.4rem' }}>
          {['all', 'general', 'course'].map((f) => (
            <button
              key={f}
              className={`btn btn-sm ${filter === f ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setFilter(f)}
            >
              {f.charAt(0).toUpperCase() + f.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="card">
          <div className="empty-state">
            <div className="empty-state-icon"><Megaphone size={36} /></div>
            <h3>No announcements</h3>
          </div>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {filtered.map((a) => (
            <div key={a._id} className="card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                <h2 className="card-title">{a.title}</h2>
                <span className={`badge ${a.course ? 'badge-primary' : 'badge-warning'}`}>
                  {a.course ? `${a.course.code} — ${a.course.name}` : 'General'}
                </span>
              </div>
              <p style={{ marginBottom: '0.75rem' }}>{a.message}</p>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                Posted by {a.postedBy?.name || 'Staff'} · {new Date(a.createdAt).toLocaleString()}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
