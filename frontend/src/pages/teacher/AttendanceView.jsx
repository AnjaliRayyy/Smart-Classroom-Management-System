import React, { useEffect, useState } from 'react';
import { ClipboardList, Search, Edit2, AlertTriangle, Users } from 'lucide-react';
import api from '../../api/axios';
import { useAuth } from '../../context/AuthContext';
import LoadingSpinner from '../../components/LoadingSpinner';
import Modal from '../../components/Modal';
import { toast } from '../../components/Alert';

/**
 * AttendanceView — shared for Teacher & Admin:
 * - Student Summary Report (per-student present/absent/%, filter by below-threshold)
 * - Session-wise Records (view, filter, and teacher edit)
 */
export default function AttendanceView() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';

  const [courses, setCourses] = useState([]);
  const [selectedCourseId, setSelectedCourseId] = useState('');
  const [sessions, setSessions] = useState([]);
  const [studentSummary, setStudentSummary] = useState([]);
  const [threshold, setThreshold] = useState(75);

  const [viewMode, setViewMode] = useState('report'); // 'report' | 'sessions'
  const [thresholdFilter, setThresholdFilter] = useState('all'); // 'all' | 'below' | 'above'
  const [dateFilter, setDateFilter] = useState('');
  const [studentFilter, setStudentFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [fetchingRecords, setFetchingRecords] = useState(false);

  // Edit modal state (teacher only)
  const [editingSession, setEditingSession] = useState(null);
  const [editRecords, setEditRecords] = useState({});
  const [savingEdit, setSavingEdit] = useState(false);

  useEffect(() => {
    const fetchCourses = async () => {
      try {
        const myId = user?.id || user?._id;
        const { data } = await api.get('/courses');
        const allCourses = data.data || [];
        const visibleCourses = isAdmin
          ? allCourses
          : allCourses.filter((c) => (c.teacher?._id || c.teacher) === myId);
        setCourses(visibleCourses);
        if (visibleCourses.length > 0) setSelectedCourseId(visibleCourses[0]._id);
      } catch {
        toast('Failed to load courses.', 'danger');
      } finally {
        setLoading(false);
      }
    };
    fetchCourses();
  }, [user, isAdmin]);

  const fetchAttendance = async (courseId) => {
    if (!courseId) return;
    setFetchingRecords(true);
    try {
      const { data } = await api.get(`/attendance/course/${courseId}`);
      setSessions(data.data?.sessions || []);
      setStudentSummary(data.data?.studentSummary || []);
      setThreshold(data.data?.threshold ?? 75);
    } catch {
      toast('Failed to load attendance records.', 'danger');
    } finally {
      setFetchingRecords(false);
    }
  };

  useEffect(() => {
    fetchAttendance(selectedCourseId);
  }, [selectedCourseId]);

  const openEditModal = (session) => {
    const map = {};
    (session.records || []).forEach((rec) => {
      const sid = rec.student?._id || rec.student;
      if (sid) map[sid] = rec.status;
    });
    setEditRecords(map);
    setEditingSession(session);
  };

  const handleSaveEdit = async () => {
    if (!editingSession) return;
    setSavingEdit(true);
    try {
      const payload = {
        records: Object.entries(editRecords).map(([student, status]) => ({ student, status })),
      };
      await api.put(`/attendance/${editingSession._id}`, payload);
      await fetchAttendance(selectedCourseId);
      setEditingSession(null);
      toast('Attendance updated successfully!', 'success');
    } catch (err) {
      toast(err.response?.data?.message || 'Failed to update attendance.', 'danger');
    } finally {
      setSavingEdit(false);
    }
  };

  const markAllEdit = (status) => {
    setEditRecords((prev) => {
      const next = {};
      Object.keys(prev).forEach((k) => { next[k] = status; });
      return next;
    });
  };

  if (loading) return <LoadingSpinner message="Loading courses..." />;

  const q = studentFilter.trim().toLowerCase();

  // Filtered Student Summary Report rows
  const filteredSummary = studentSummary.filter((item) => {
    const s = item.student || {};
    const matchSearch =
      !q ||
      (s.name || '').toLowerCase().includes(q) ||
      (s.rollNumber || '').toLowerCase().includes(q) ||
      (s.email || '').toLowerCase().includes(q);
    const isLow = item.lowAttendance ?? (item.total > 0 && item.percentage < threshold);
    const matchThreshold =
      thresholdFilter === 'all' ||
      (thresholdFilter === 'below' && isLow) ||
      (thresholdFilter === 'above' && !isLow);
    return matchSearch && matchThreshold;
  });

  const belowThresholdCount = studentSummary.filter(
    (item) => item.lowAttendance ?? (item.total > 0 && item.percentage < threshold)
  ).length;

  // Filtered Session-wise rows
  const filteredSessions = sessions.filter((s) => {
    if (!dateFilter) return true;
    const dt = s.sessionDate || s.date;
    return dt ? new Date(dt).toISOString().slice(0, 10) === dateFilter : false;
  });

  const formatSessionLabel = (session) => {
    if (session.isExtraSession) {
      const t = session.booking ? `${session.booking.startTime}-${session.booking.endTime}` : '';
      return `Extra Session${t ? ` · ${t}` : ''}`;
    }
    if (session.timetableSlot) {
      return `${session.timetableSlot.day} · ${session.timetableSlot.startTime}-${session.timetableSlot.endTime}`;
    }
    return 'Scheduled';
  };

  const rows = [];
  filteredSessions.forEach((session) => {
    const dateStr = new Date(session.sessionDate || session.date).toLocaleDateString();
    const sessionLabel = formatSessionLabel(session);
    (session.records || []).forEach((rec) => {
      const studentName = rec.student?.name || 'Unknown';
      const studentRoll = rec.student?.rollNumber || '';
      const studentEmail = rec.student?.email || '';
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
        session,
        sessionLabel,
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
          <h1 className="page-title"><ClipboardList size={24} /> Attendance Reports</h1>
          <p className="page-subtitle">
            View student attendance percentages, flag students below {threshold}%, and inspect session history
          </p>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button
            type="button"
            className={`btn btn-sm ${viewMode === 'report' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setViewMode('report')}
          >
            <Users size={14} /> Student Report
          </button>
          <button
            type="button"
            className={`btn btn-sm ${viewMode === 'sessions' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setViewMode('sessions')}
          >
            <ClipboardList size={14} /> Session Records
          </button>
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

          {viewMode === 'report' ? (
            <select
              className="form-control"
              style={{ width: 'auto' }}
              value={thresholdFilter}
              onChange={(e) => setThresholdFilter(e.target.value)}
            >
              <option value="all">All Students ({studentSummary.length})</option>
              <option value="below">Below {threshold}% ({belowThresholdCount})</option>
              <option value="above">Meets {threshold}%+ ({studentSummary.length - belowThresholdCount})</option>
            </select>
          ) : (
            <input
              type="date"
              className="form-control"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              title="Filter by date"
            />
          )}

          <div className="search-bar">
            <Search size={16} />
            <input
              type="text"
              placeholder="Filter by name, roll number, or email..."
              value={studentFilter}
              onChange={(e) => setStudentFilter(e.target.value)}
            />
          </div>

          {(dateFilter || studentFilter || thresholdFilter !== 'all') && (
            <button
              className="btn btn-secondary btn-sm"
              onClick={() => { setDateFilter(''); setStudentFilter(''); setThresholdFilter('all'); }}
            >
              Clear Filters
            </button>
          )}
        </div>

        {fetchingRecords ? (
          <LoadingSpinner message="Loading attendance data..." />
        ) : viewMode === 'report' ? (
          filteredSummary.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state-icon"><Users size={36} /></div>
              <h3>No matching students found</h3>
            </div>
          ) : (
            <div className="table-wrapper">
              <table className="table">
                <thead>
                  <tr>
                    <th>Roll Number</th>
                    <th>Student</th>
                    <th>Email</th>
                    <th>Present</th>
                    <th>Absent</th>
                    <th>Total</th>
                    <th>Percentage</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredSummary.map((item) => {
                    const s = item.student || {};
                    const isLow = item.lowAttendance ?? (item.total > 0 && item.percentage < threshold);
                    return (
                      <tr key={s.id || s._id}>
                        <td>{s.rollNumber || '—'}</td>
                        <td><strong>{s.name || 'Unknown'}</strong></td>
                        <td>{s.email || '—'}</td>
                        <td>{item.present}</td>
                        <td>{item.absent}</td>
                        <td>{item.total}</td>
                        <td>
                          <strong>{item.percentage.toFixed(1)}%</strong>
                        </td>
                        <td>
                          {item.total === 0 ? (
                            <span className="badge badge-secondary">No sessions</span>
                          ) : isLow ? (
                            <span className="badge badge-danger">
                              <AlertTriangle size={12} /> Below {threshold}%
                            </span>
                          ) : (
                            <span className="badge badge-success">Good</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )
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
                  <th>Session</th>
                  <th>Roll Number</th>
                  <th>Student</th>
                  <th>Email</th>
                  <th>Status</th>
                  {!isAdmin && <th>Action</th>}
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id}>
                    <td>{r.date}</td>
                    <td>
                      <span className={`badge ${r.session.isExtraSession ? 'badge-warning' : 'badge-secondary'}`}>
                        {r.sessionLabel}
                      </span>
                    </td>
                    <td>{r.studentRoll || '—'}</td>
                    <td><strong>{r.studentName}</strong></td>
                    <td>{r.studentEmail || '—'}</td>
                    <td>
                      <span className={`badge ${r.status === 'Present' ? 'badge-success' : 'badge-danger'}`}>
                        {r.status}
                      </span>
                    </td>
                    {!isAdmin && (
                      <td>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => openEditModal(r.session)}
                        >
                          <Edit2 size={13} /> Edit
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Edit Session Attendance Modal (Teacher) */}
      {!isAdmin && (
        <Modal
          isOpen={Boolean(editingSession)}
          title={
            editingSession
              ? `Edit Attendance — ${new Date(editingSession.sessionDate).toLocaleDateString()} (${formatSessionLabel(editingSession)})`
              : 'Edit Attendance'
          }
          onCancel={() => setEditingSession(null)}
          onConfirm={handleSaveEdit}
          confirmLabel="Save Changes"
          loading={savingEdit}
        >
          {editingSession && (
            <div>
              <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end', marginBottom: '0.75rem' }}>
                <button type="button" className="btn btn-success btn-sm" onClick={() => markAllEdit('Present')}>
                  Mark All Present
                </button>
                <button type="button" className="btn btn-danger btn-sm" onClick={() => markAllEdit('Absent')}>
                  Mark All Absent
                </button>
              </div>
              <div className="table-wrapper" style={{ maxHeight: '360px', overflowY: 'auto' }}>
                <table className="table">
                  <thead>
                    <tr>
                      <th>Roll</th>
                      <th>Student</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(editingSession.records || []).map((rec) => {
                      const sid = rec.student?._id || rec.student;
                      const status = editRecords[sid] || rec.status;
                      return (
                        <tr key={sid}>
                          <td>{rec.student?.rollNumber || '—'}</td>
                          <td><strong>{rec.student?.name || 'Unknown'}</strong></td>
                          <td>
                            <div style={{ display: 'flex', gap: '0.4rem' }}>
                              <button
                                type="button"
                                className={`btn btn-sm ${status === 'Present' ? 'btn-success' : 'btn-secondary'}`}
                                onClick={() => setEditRecords((prev) => ({ ...prev, [sid]: 'Present' }))}
                              >
                                Present
                              </button>
                              <button
                                type="button"
                                className={`btn btn-sm ${status === 'Absent' ? 'btn-danger' : 'btn-secondary'}`}
                                onClick={() => setEditRecords((prev) => ({ ...prev, [sid]: 'Absent' }))}
                              >
                                Absent
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </Modal>
      )}
    </div>
  );
}
