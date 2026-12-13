import React, { useEffect, useState } from 'react';
import { Trophy, Search } from 'lucide-react';
import api from '../../api/axios';
import LoadingSpinner from '../../components/LoadingSpinner';
import { toast } from '../../components/Alert';

/**
 * Student Results — view and filter published exam results.
 */
export default function StudentResults() {
  const [results, setResults] = useState([]);
  const [courseFilter, setCourseFilter] = useState('');
  const [examFilter, setExamFilter] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchResults = async () => {
      try {
        const { data } = await api.get('/results/my');
        setResults(data.data || []);
      } catch {
        toast('Failed to load exam results.', 'danger');
      } finally {
        setLoading(false);
      }
    };
    fetchResults();
  }, []);

  if (loading) return <LoadingSpinner message="Loading exam results..." />;

  const uniqueCourses = Array.from(
    new Map(
      results
        .filter((r) => r.course)
        .map((r) => [r.course._id, r.course])
    ).values()
  );

  const filtered = results.filter((r) => {
    const matchCourse = !courseFilter || r.course?._id === courseFilter;
    const matchExam = !examFilter.trim() || (r.examName || '').toLowerCase().includes(examFilter.trim().toLowerCase());
    return matchCourse && matchExam;
  });

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1 className="page-title"><Trophy size={24} /> Exam Results</h1>
          <p className="page-subtitle">Your published examination scores</p>
        </div>
      </div>

      <div className="card">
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
            {uniqueCourses.map((c) => (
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

        {filtered.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon"><Trophy size={36} /></div>
            <h3>{results.length === 0 ? 'No published results yet' : 'No matching results found'}</h3>
          </div>
        ) : (
          <div className="table-wrapper">
            <table className="table">
              <thead>
                <tr>
                  <th>Course</th>
                  <th>Exam Name</th>
                  <th>Marks Obtained</th>
                  <th>Max Marks</th>
                  <th>Percentage</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((r) => {
                  const marks = r.myMarks ?? null;
                  const pct = r.percentage ?? (marks !== null && r.maxMarks ? ((marks / r.maxMarks) * 100).toFixed(1) : null);
                  return (
                    <tr key={r._id}>
                      <td><strong>{r.course?.code}</strong> — {r.course?.name}</td>
                      <td>{r.examName}</td>
                      <td>{marks !== null ? <strong>{marks}</strong> : '—'}</td>
                      <td>{r.maxMarks}</td>
                      <td>
                        {pct !== null ? (
                          <span className={`badge ${Number(pct) >= 50 ? 'badge-success' : 'badge-danger'}`}>
                            {pct}%
                          </span>
                        ) : '—'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
