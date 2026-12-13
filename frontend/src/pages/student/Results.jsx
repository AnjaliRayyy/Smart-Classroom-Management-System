import React, { useEffect, useState } from 'react';
import { Trophy } from 'lucide-react';
import api from '../../api/axios';
import LoadingSpinner from '../../components/LoadingSpinner';
import { toast } from '../../components/Alert';

/**
 * Student Results — view published exam results.
 */
export default function StudentResults() {
  const [results, setResults] = useState([]);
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

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1 className="page-title"><Trophy size={24} /> Exam Results</h1>
          <p className="page-subtitle">Your published examination scores</p>
        </div>
      </div>

      {results.length === 0 ? (
        <div className="card">
          <div className="empty-state">
            <div className="empty-state-icon"><Trophy size={36} /></div>
            <h3>No published results yet</h3>
          </div>
        </div>
      ) : (
        <div className="card">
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
                {results.map((r) => {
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
        </div>
      )}
    </div>
  );
}
