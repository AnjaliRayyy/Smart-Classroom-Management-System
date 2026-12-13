import React, { useEffect, useState } from 'react';
import { FileText, Search, Download } from 'lucide-react';
import api from '../../api/axios';
import LoadingSpinner from '../../components/LoadingSpinner';
import { toast } from '../../components/Alert';

/**
 * Student Materials — browse and download study materials per course.
 */
export default function StudentMaterials() {
  const [materials, setMaterials] = useState([]);
  const [courseFilter, setCourseFilter] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchMaterials = async () => {
      try {
        const cRes = await api.get('/courses');
        const courses = cRes.data.data || [];
        const matResponses = await Promise.all(
          courses.map((c) => api.get(`/materials/course/${c._id}`).catch(() => ({ data: { data: [] } })))
        );
        setMaterials(matResponses.flatMap((r) => r.data.data || []));
      } catch {
        toast('Failed to load study materials.', 'danger');
      } finally {
        setLoading(false);
      }
    };
    fetchMaterials();
  }, []);

  if (loading) return <LoadingSpinner message="Loading materials..." />;

  const uniqueCourses = Array.from(
    new Map(
      materials
        .filter((m) => m.course)
        .map((m) => [m.course._id, m.course])
    ).values()
  );

  const filtered = materials.filter((m) => {
    const matchCourse = !courseFilter || m.course?._id === courseFilter;
    const matchSearch =
      !search ||
      m.title.toLowerCase().includes(search.toLowerCase()) ||
      (m.originalName || '').toLowerCase().includes(search.toLowerCase());
    return matchCourse && matchSearch;
  });

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1 className="page-title"><FileText size={24} /> Study Materials</h1>
          <p className="page-subtitle">Browse and download lecture notes & resources</p>
        </div>
      </div>

      <div className="card">
        <div className="filters">
          <div className="search-bar">
            <Search size={16} />
            <input
              type="text"
              placeholder="Search materials..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <select
            className="form-control"
            value={courseFilter}
            onChange={(e) => setCourseFilter(e.target.value)}
          >
            <option value="">All Courses</option>
            {uniqueCourses.map((c) => (
              <option key={c._id} value={c._id}>{c.code} — {c.name}</option>
            ))}
          </select>
        </div>

        {filtered.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon"><FileText size={36} /></div>
            <h3>No study materials found</h3>
          </div>
        ) : (
          <div className="table-wrapper">
            <table className="table">
              <thead>
                <tr>
                  <th>Title</th>
                  <th>Course</th>
                  <th>File Name</th>
                  <th>Uploaded</th>
                  <th>Download</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((m) => (
                  <tr key={m._id}>
                    <td><strong>{m.title}</strong></td>
                    <td><span className="badge badge-primary">{m.course?.code || '—'}</span></td>
                    <td>{m.originalName || m.filename}</td>
                    <td>{new Date(m.uploadedAt || m.createdAt).toLocaleDateString()}</td>
                    <td>
                      <a
                        href={m.fileUrl || m.downloadUrl || `/api/materials/${m._id}/download`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn btn-primary btn-sm"
                      >
                        <Download size={14} /> Download
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
