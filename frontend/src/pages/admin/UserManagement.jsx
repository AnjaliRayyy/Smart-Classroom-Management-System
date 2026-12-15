import React, { useEffect, useState } from 'react';
import { Users, Search, UserPlus } from 'lucide-react';
import api from '../../api/axios';
import { useAuth } from '../../context/AuthContext';
import LoadingSpinner from '../../components/LoadingSpinner';
import Modal from '../../components/Modal';
import Alert, { toast } from '../../components/Alert';

const ROLE_BADGE = { admin: 'badge-primary', teacher: 'badge-warning', student: 'badge-secondary' };

/**
 * Admin User Management — list, filter, approve/suspend, view, edit, reset password, delete users.
 */
export default function UserManagement() {
  const { user: currentUser } = useAuth();
  const myId = currentUser?.id || currentUser?._id;

  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [error, setError] = useState('');

  // Modals state
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [addForm, setAddForm] = useState({
    name: '',
    role: 'student',
    email: '',
    password: '',
    rollNumber: '',
    phone: '',
    department: 'CSE',
    registrationYear: '2024',
    academicSession: '2026-2027',
    semester: '5',
    employeeId: '',
    designation: '',
    qualification: '',
    isApproved: true,
  });
  const [viewUser, setViewUser] = useState(null);
  const [editUser, setEditUser] = useState(null);
  const [editForm, setEditForm] = useState({});
  const [resetUser, setResetUser] = useState(null);
  const [newPassword, setNewPassword] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);

  const fetchUsers = async () => {
    try {
      const { data } = await api.get('/users');
      setUsers(data.data || []);
    } catch {
      setError('Failed to load users.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchUsers(); }, []);

  const openAddModal = () => {
    setAddForm({
      name: '',
      role: 'student',
      email: '',
      password: '',
      rollNumber: '',
      phone: '',
      department: 'CSE',
      registrationYear: '2024',
      academicSession: '2026-2027',
      semester: '5',
      employeeId: '',
      designation: '',
      qualification: '',
      isApproved: true,
    });
    setAddModalOpen(true);
  };

  const handleCreateUser = async () => {
    if (!addForm.name.trim()) {
      toast('Full name is required.', 'danger');
      return;
    }
    if (addForm.password.length < 6) {
      toast('Password must be at least 6 characters.', 'danger');
      return;
    }
    if (addForm.role === 'student' && !addForm.rollNumber.trim()) {
      toast('University roll number is required for students.', 'danger');
      return;
    }
    if (addForm.role !== 'student' && !addForm.email.trim()) {
      toast('Email is required for teachers and admins.', 'danger');
      return;
    }

    setActionLoading(true);
    try {
      const payload = {
        name: addForm.name.trim(),
        role: addForm.role,
        password: addForm.password,
        isApproved: addForm.isApproved,
        ...(addForm.email.trim() ? { email: addForm.email.trim() } : {}),
        ...(addForm.phone.trim() ? { phone: addForm.phone.trim() } : {}),
        ...(addForm.department.trim() ? { department: addForm.department.trim() } : {}),
      };
      if (addForm.role === 'student') {
        payload.rollNumber = addForm.rollNumber.trim();
        if (addForm.registrationYear) payload.registrationYear = Number(addForm.registrationYear);
        if (addForm.academicSession.trim()) payload.academicSession = addForm.academicSession.trim();
        if (addForm.semester.trim()) payload.semester = addForm.semester.trim();
      } else if (addForm.role === 'teacher') {
        if (addForm.employeeId.trim()) payload.employeeId = addForm.employeeId.trim();
        if (addForm.designation.trim()) payload.designation = addForm.designation.trim();
        if (addForm.qualification.trim()) payload.qualification = addForm.qualification.trim();
      }

      const { data } = await api.post('/users', payload);
      setUsers((prev) => [data.data, ...prev]);
      setAddModalOpen(false);
      toast('User created successfully!', 'success');
    } catch (err) {
      toast(err.response?.data?.message || 'Failed to create user.', 'danger');
    } finally {
      setActionLoading(false);
    }
  };

  const toggleApproval = async (u, approve) => {
    try {
      const { data } = await api.patch(`/users/${u._id}/approve`, { isApproved: approve });
      toast(approve ? `${u.name} approved!` : `${u.name} suspended.`, 'success');
      setUsers((prev) => prev.map((item) => (item._id === u._id ? data.data : item)));
    } catch (err) {
      toast(err.response?.data?.message || 'Action failed.', 'danger');
    }
  };

  const openEdit = (u) => {
    setEditUser(u);
    setEditForm({
      name: u.name || '',
      email: u.email || '',
      rollNumber: u.rollNumber || '',
      phone: u.phone || '',
      department: u.department || '',
      registrationYear: u.registrationYear ? String(u.registrationYear) : '',
      academicSession: u.academicSession || '',
      semester: u.semester || '',
      employeeId: u.employeeId || '',
      designation: u.designation || '',
      qualification: u.qualification || '',
    });
  };

  const handleEditSave = async () => {
    if (!editForm.name.trim()) {
      toast('Name cannot be empty.', 'danger');
      return;
    }
    setActionLoading(true);
    try {
      const { data } = await api.put(`/users/${editUser._id}`, {
        ...editForm,
        registrationYear: editForm.registrationYear ? Number(editForm.registrationYear) : '',
      });
      setUsers((prev) => prev.map((u) => (u._id === editUser._id ? data.data : u)));
      setEditUser(null);
      toast('User updated successfully!', 'success');
    } catch (err) {
      toast(err.response?.data?.message || 'Failed to update user.', 'danger');
    } finally {
      setActionLoading(false);
    }
  };

  const handlePasswordReset = async () => {
    if (newPassword.length < 6) {
      toast('Password must be at least 6 characters.', 'danger');
      return;
    }
    setActionLoading(true);
    try {
      await api.patch(`/users/${resetUser._id}/reset-password`, { newPassword });
      setResetUser(null);
      setNewPassword('');
      toast('Password reset successfully!', 'success');
    } catch (err) {
      toast(err.response?.data?.message || 'Failed to reset password.', 'danger');
    } finally {
      setActionLoading(false);
    }
  };

  const handleDelete = async () => {
    setActionLoading(true);
    try {
      await api.delete(`/users/${deleteTarget._id}`);
      setUsers((prev) => prev.filter((u) => u._id !== deleteTarget._id));
      setDeleteTarget(null);
      toast('User deleted.', 'success');
    } catch (err) {
      toast(err.response?.data?.message || 'Failed to delete user.', 'danger');
    } finally {
      setActionLoading(false);
    }
  };

  const pendingCount = users.filter((u) => u.role !== 'admin' && !u.isApproved).length;

  const filtered = users.filter((u) => {
    const q = search.toLowerCase();
    const matchSearch =
      !q ||
      u.name?.toLowerCase().includes(q) ||
      u.email?.toLowerCase().includes(q) ||
      u.rollNumber?.toLowerCase().includes(q) ||
      u.employeeId?.toLowerCase().includes(q);
    const matchRole = !roleFilter || u.role === roleFilter;
    const matchStatus =
      !statusFilter ||
      (statusFilter === 'pending' && !u.isApproved) ||
      (statusFilter === 'approved' && u.isApproved);
    return matchSearch && matchRole && matchStatus;
  });

  if (loading) return <LoadingSpinner message="Loading users..." />;

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1 className="page-title"><Users size={24} /> User Management</h1>
          <p className="page-subtitle">
            {users.length} total users · {pendingCount} pending approval
          </p>
        </div>
        <button type="button" className="btn btn-primary" onClick={openAddModal}>
          <UserPlus size={16} /> Add User
        </button>
      </div>

      {error && <Alert type="danger" message={error} />}

      <div className="card">
        <div className="filters">
          <div className="search-bar">
            <Search size={16} />
            <input
              type="text"
              placeholder="Search by name, roll number, or email..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <select className="form-control" style={{ width: 'auto' }} value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)}>
            <option value="">All Roles</option>
            <option value="admin">Admin</option>
            <option value="teacher">Teacher</option>
            <option value="student">Student</option>
          </select>
          <select className="form-control" style={{ width: 'auto' }} value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="">All Status</option>
            <option value="pending">Pending Approval</option>
            <option value="approved">Approved</option>
          </select>
        </div>

        <div className="table-wrapper">
          <table className="table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Roll / ID</th>
                <th>Email</th>
                <th>Department</th>
                <th>Role</th>
                <th>Status</th>
                <th>Joined</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr><td colSpan={8} style={{ textAlign: 'center', color: 'var(--text-muted)' }}>No users found</td></tr>
              ) : filtered.map((u) => {
                const isSelf = u._id === myId;
                return (
                  <tr key={u._id}>
                    <td><strong>{u.name}</strong></td>
                    <td>{u.rollNumber || u.employeeId || '—'}</td>
                    <td>{u.email || '—'}</td>
                    <td>{u.department || '—'}</td>
                    <td><span className={`badge ${ROLE_BADGE[u.role] || 'badge-secondary'}`}>{u.role}</span></td>
                    <td>
                      {u.role === 'admin' ? (
                        <span className="badge badge-success">Active</span>
                      ) : u.isApproved ? (
                        <span className="badge badge-success">Approved</span>
                      ) : (
                        <span className="badge badge-warning">Pending</span>
                      )}
                    </td>
                    <td>{new Date(u.createdAt).toLocaleDateString()}</td>
                    <td>
                      <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                        {u.role !== 'admin' && (
                          u.isApproved ? (
                            <button className="btn btn-secondary btn-sm" onClick={() => toggleApproval(u, false)}>
                              Suspend
                            </button>
                          ) : (
                            <button className="btn btn-success btn-sm" onClick={() => toggleApproval(u, true)}>
                              Approve
                            </button>
                          )
                        )}
                        <button className="btn btn-secondary btn-sm" onClick={() => setViewUser(u)}>
                          View
                        </button>
                        <button className="btn btn-secondary btn-sm" onClick={() => openEdit(u)}>
                          Edit
                        </button>
                        <button
                          className="btn btn-secondary btn-sm"
                          onClick={() => { setResetUser(u); setNewPassword(''); }}
                        >
                          Reset PW
                        </button>
                        {!isSelf && (
                          <button className="btn btn-danger btn-sm" onClick={() => setDeleteTarget(u)}>
                            Delete
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* View User Details Modal */}
      <Modal
        isOpen={Boolean(viewUser)}
        title="User Details"
        onCancel={() => setViewUser(null)}
      >
        {viewUser && (
          <div style={{ display: 'grid', gap: '0.6rem' }}>
            <div><strong>Name:</strong> {viewUser.name}</div>
            <div><strong>Role:</strong> {viewUser.role}</div>
            <div><strong>Status:</strong> {viewUser.isApproved ? 'Approved / Active' : 'Pending Approval'}</div>
            <div><strong>Email:</strong> {viewUser.email || 'Not provided'}</div>
            <div><strong>Contact Number:</strong> {viewUser.phone || 'Not provided'}</div>
            <div><strong>Department:</strong> {viewUser.department || 'Not provided'}</div>
            {viewUser.role === 'student' && (
              <>
                <div><strong>University Roll Number:</strong> {viewUser.rollNumber || 'Not provided'}</div>
                <div><strong>Registration Year:</strong> {viewUser.registrationYear || 'Not provided'}</div>
                <div><strong>Academic Session:</strong> {viewUser.academicSession || 'Not provided'}</div>
                <div><strong>Semester:</strong> {viewUser.semester || 'Not provided'}</div>
              </>
            )}
            {viewUser.role === 'teacher' && (
              <>
                <div><strong>Employee ID:</strong> {viewUser.employeeId || 'Not provided'}</div>
                <div><strong>Designation:</strong> {viewUser.designation || 'Not provided'}</div>
                <div><strong>Qualification:</strong> {viewUser.qualification || 'Not provided'}</div>
              </>
            )}
            <div><strong>Joined:</strong> {new Date(viewUser.createdAt).toLocaleString()}</div>
          </div>
        )}
      </Modal>

      {/* Edit User Modal */}
      <Modal
        isOpen={Boolean(editUser)}
        title={`Edit User — ${editUser?.name || ''}`}
        onCancel={() => setEditUser(null)}
        onConfirm={handleEditSave}
        confirmLabel="Save Changes"
        loading={actionLoading}
      >
        {editUser && (
          <div>
            <div className="form-group">
              <label className="form-label">Full Name</label>
              <input
                className="form-control"
                value={editForm.name}
                onChange={(e) => setEditForm((f) => ({ ...f, name: e.target.value }))}
              />
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Email</label>
                <input
                  type="email"
                  className="form-control"
                  value={editForm.email}
                  onChange={(e) => setEditForm((f) => ({ ...f, email: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Contact Number</label>
                <input
                  className="form-control"
                  value={editForm.phone}
                  onChange={(e) => setEditForm((f) => ({ ...f, phone: e.target.value }))}
                />
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Department</label>
                <input
                  className="form-control"
                  value={editForm.department}
                  onChange={(e) => setEditForm((f) => ({ ...f, department: e.target.value }))}
                />
              </div>
              {editUser.role === 'student' && (
                <div className="form-group">
                  <label className="form-label">University Roll Number</label>
                  <input
                    className="form-control"
                    value={editForm.rollNumber}
                    onChange={(e) => setEditForm((f) => ({ ...f, rollNumber: e.target.value }))}
                  />
                </div>
              )}
              {editUser.role === 'teacher' && (
                <div className="form-group">
                  <label className="form-label">Employee ID</label>
                  <input
                    className="form-control"
                    value={editForm.employeeId}
                    onChange={(e) => setEditForm((f) => ({ ...f, employeeId: e.target.value }))}
                  />
                </div>
              )}
            </div>

            {editUser.role === 'student' && (
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Registration Year</label>
                  <input
                    type="number"
                    className="form-control"
                    value={editForm.registrationYear}
                    onChange={(e) => setEditForm((f) => ({ ...f, registrationYear: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Academic Session</label>
                  <input
                    className="form-control"
                    value={editForm.academicSession}
                    onChange={(e) => setEditForm((f) => ({ ...f, academicSession: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Semester</label>
                  <input
                    className="form-control"
                    value={editForm.semester}
                    onChange={(e) => setEditForm((f) => ({ ...f, semester: e.target.value }))}
                  />
                </div>
              </div>
            )}

            {editUser.role === 'teacher' && (
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Designation</label>
                  <input
                    className="form-control"
                    value={editForm.designation}
                    onChange={(e) => setEditForm((f) => ({ ...f, designation: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Qualification</label>
                  <input
                    className="form-control"
                    value={editForm.qualification}
                    onChange={(e) => setEditForm((f) => ({ ...f, qualification: e.target.value }))}
                  />
                </div>
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* Reset Password Modal */}
      <Modal
        isOpen={Boolean(resetUser)}
        title={`Reset Password — ${resetUser?.name || ''}`}
        onCancel={() => { setResetUser(null); setNewPassword(''); }}
        onConfirm={handlePasswordReset}
        confirmLabel="Reset Password"
        loading={actionLoading}
      >
        <div className="form-group">
          <label className="form-label">New Password (min 6 characters)</label>
          <input
            type="password"
            className="form-control"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="Enter new password"
          />
        </div>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={Boolean(deleteTarget)}
        title="Delete User"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        confirmLabel="Delete"
        confirmVariant="btn-danger"
        loading={actionLoading}
      >
        <p>
          Are you sure you want to permanently delete <strong>{deleteTarget?.name}</strong> (
          {deleteTarget?.rollNumber || deleteTarget?.email})?
        </p>
      </Modal>

      {/* Add New User Modal */}
      <Modal
        isOpen={addModalOpen}
        title="Add New User"
        onCancel={() => setAddModalOpen(false)}
        onConfirm={handleCreateUser}
        confirmLabel="Create User"
        loading={actionLoading}
      >
        <div>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Full Name *</label>
              <input
                className="form-control"
                value={addForm.name}
                onChange={(e) => setAddForm((f) => ({ ...f, name: e.target.value }))}
                placeholder="e.g. Anjali Ray"
              />
            </div>
            <div className="form-group">
              <label className="form-label">Role *</label>
              <select
                className="form-control"
                value={addForm.role}
                onChange={(e) => setAddForm((f) => ({ ...f, role: e.target.value }))}
              >
                <option value="student">Student</option>
                <option value="teacher">Teacher</option>
                <option value="admin">Admin</option>
              </select>
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label">
                Email {addForm.role === 'student' ? '(optional)' : '*'}
              </label>
              <input
                type="email"
                className="form-control"
                value={addForm.email}
                onChange={(e) => setAddForm((f) => ({ ...f, email: e.target.value }))}
                placeholder="user@gmail.com"
              />
            </div>
            <div className="form-group">
              <label className="form-label">Password * (min 6 chars)</label>
              <input
                type="password"
                className="form-control"
                value={addForm.password}
                onChange={(e) => setAddForm((f) => ({ ...f, password: e.target.value }))}
                placeholder="Min 6 characters"
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Contact Number</label>
              <input
                className="form-control"
                value={addForm.phone}
                onChange={(e) => setAddForm((f) => ({ ...f, phone: e.target.value }))}
                placeholder="+91 9876543210"
              />
            </div>
            <div className="form-group">
              <label className="form-label">Department</label>
              <input
                className="form-control"
                value={addForm.department}
                onChange={(e) => setAddForm((f) => ({ ...f, department: e.target.value }))}
                placeholder="CSE"
              />
            </div>
          </div>

          {addForm.role === 'student' && (
            <>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">University Roll Number *</label>
                  <input
                    className="form-control"
                    value={addForm.rollNumber}
                    onChange={(e) => setAddForm((f) => ({ ...f, rollNumber: e.target.value }))}
                    placeholder="e.g. 13000124136"
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Registration Year</label>
                  <input
                    type="number"
                    className="form-control"
                    value={addForm.registrationYear}
                    onChange={(e) => setAddForm((f) => ({ ...f, registrationYear: e.target.value }))}
                  />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Academic Session</label>
                  <input
                    className="form-control"
                    value={addForm.academicSession}
                    onChange={(e) => setAddForm((f) => ({ ...f, academicSession: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Semester</label>
                  <input
                    className="form-control"
                    value={addForm.semester}
                    onChange={(e) => setAddForm((f) => ({ ...f, semester: e.target.value }))}
                  />
                </div>
              </div>
            </>
          )}

          {addForm.role === 'teacher' && (
            <>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Employee ID</label>
                  <input
                    className="form-control"
                    value={addForm.employeeId}
                    onChange={(e) => setAddForm((f) => ({ ...f, employeeId: e.target.value }))}
                    placeholder="e.g. CSE-NP"
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Designation</label>
                  <input
                    className="form-control"
                    value={addForm.designation}
                    onChange={(e) => setAddForm((f) => ({ ...f, designation: e.target.value }))}
                    placeholder="Assistant Professor"
                  />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Qualification</label>
                <input
                  className="form-control"
                  value={addForm.qualification}
                  onChange={(e) => setAddForm((f) => ({ ...f, qualification: e.target.value }))}
                  placeholder="M.Tech, Ph.D."
                />
              </div>
            </>
          )}

          {addForm.role !== 'admin' && (
            <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: '0.5rem', fontSize: '0.9rem', cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={addForm.isApproved}
                onChange={(e) => setAddForm((f) => ({ ...f, isApproved: e.target.checked }))}
              />
              Approve account immediately (allow login)
            </label>
          )}
        </div>
      </Modal>
    </div>
  );
}
