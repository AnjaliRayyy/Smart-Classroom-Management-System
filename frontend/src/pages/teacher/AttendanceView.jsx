import React, { useEffect, useState } from 'react';
import { ClipboardList, Search } from 'lucide-react';
import api from '../../api/axios';
import { useAuth } from '../../context/AuthContext';
import LoadingSpinner from '../../components/LoadingSpinner';
import { toast } from '../../components/Alert';

/**
 * Teacher AttendanceView — view attendance records per course, filter by student or date.
 */
export default function AttendanceView() {
  const { user } = useAuth();
  const [courses, setCourses] = useState([]);
  const [selectedCourseId, setSelectedCourseId] = useState('');
  const [sessions, setSessions] = useState([]);
  const [dateFilter, setDateFilter] = useState('');
  const [studentFilter, setStudentFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [fetchingRecords, setFetchingRecords] = useState(false);

  useEffect(() => {
    const fetchCourses = async () => {
      try {
        const myId = user?.id || user?._id;
        const { data } = await api.get('/courses');
        const myCourses = (data.data || []).filter(
          (c) => (c.teacher?._id || c.teacher) === myId
        );
        setCourses(myCourses);
        if (myCourses.length > 0) setSelectedCourseId(myCourses[0]._id);
      } catch {
        toast('Failed to load courses.', 'danger');
      } finally {
        setLoading(false);
      }
    };
    fetchCourses();
  }, [user]);

  useEffect(() => {
    if (!selectedCourseId) return;
    const fetchAttendance = async () => {
      setFetchingRecords(true);
      try {
        const { data } = await api.get(`/attendance/course/${selectedCourseId}`);
        setSessions(data.data?.sessions || []);
      } catch {
        toast('Failed to load attendance records.', 'danger');
      } finally {
        setFetchingRecords(false);
      }
    };
    fetchAttendance();
  }, [selectedCourseId]);

  if (loading) return <LoadingSpinner message="Loading courses..." />;

  const filteredSessions = sessions.filter((s) => {
    if (!dateFilter) return true;
    const dt = s.sessionDate || s.date;
    return dt ? new Date(dt).toISOString().slice(0, 10) === dateFilter : false;
  });

  // Flatten for table display with optional student filter
  const rows = [];
  filteredSessions.forEach((session) => {
    const dateStr = new Date(session.sessionDate || session.date).toLocaleDateString();
    (session.records || []).forEach((rec) => {
      const studentName = rec.student?.name || 'Unknown';
      const studentRoll = rec.student?.rollNumber || '';
      const studentEmail = rec.student?.email || '';
      const q = studentFilter.trim().toLowerCase();
      if (
        q &&
        !studentName.toLowerCase().includes(q) &&
        !studentRoll.toLowerCase().includes(q) &&
        !studentEmail.toLowerCase().includes(q)
      ) {
        return;
      }
      rows.push({
        id: `${session._id}-${rec.student?._id || rec.student}`,
        date: dateStr,
        studentName,
        studentRoll,
        studentEmail,
        status: rec.status,
      });
    });
  });

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1 className="page-title"><ClipboardList size={24} /> Attendance Records</h1>
          <p className="page-subtitle">View and filter attendance history per course</p>
        </div>
      </div>

      <div className="card">
        <div className="filters">
          <select
            className="form-control"
            value={selectedCourseId}
            onChange={(e) => setSelectedCourseId(e.target.value)}
          >
            <option value="">— Select Course —</option>
            {courses.map((c) => (
              <option key={c._id} value={c._id}>{c.code} — {c.name}</option>
            ))}
          </select>

          <input
            type="date"
            className="form-control"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            title="Filter by date"
          />

          <div className="search-bar">
            <Search size={16} />
            <input
              type="text"
              placeholder="Filter by name, roll number, or email..."
              value={studentFilter}
              onChange={(e) => setStudentFilter(e.target.value)}
            />
          </div>

          {(dateFilter || studentFilter) && (
            <button
              className="btn btn-secondary btn-sm"
              onClick={() => { setDateFilter(''); setStudentFilter(''); }}
            >
              Clear Filters
            </button>
          )}
        </div>

        {fetchingRecords ? (
          <LoadingSpinner message="Loading records..." />
        ) : rows.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon"><ClipboardList size={36} /></div>
            <h3>No attendance records found</h3>
          </div>
        ) : (
          <div className="table-wrapper">
            <table className="table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Roll Number</th>
                  <th>Student</th>
                  <th>Email</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id}>
                    <td>{r.date}</td>
                    <td>{r.studentRoll || '—'}</td>
                    <td><strong>{r.studentName}</strong></td>
                    <td>{r.studentEmail || '—'}</td>
                    <td>
                      <span className={`badge ${r.status === 'Present' ? 'badge-success' : 'badge-danger'}`}>
                        {r.status}
                      </span>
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
