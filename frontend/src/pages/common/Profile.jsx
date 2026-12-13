import React, { useEffect, useState } from 'react';
import { User, ShieldCheck, GraduationCap, BookOpen } from 'lucide-react';
import api from '../../api/axios';
import { useAuth } from '../../context/AuthContext';
import LoadingSpinner from '../../components/LoadingSpinner';
import { toast } from '../../components/Alert';

const ROLE_META = {
  admin: { label: 'Administrator', icon: <ShieldCheck size={14} />, badgeClass: 'badge-primary' },
  teacher: { label: 'Teacher', icon: <GraduationCap size={14} />, badgeClass: 'badge-warning' },
  student: { label: 'Student', icon: <BookOpen size={14} />, badgeClass: 'badge-secondary' },
};

/**
 * Shared Profile page for Admin, Teacher, and Student roles.
 */
export default function Profile() {
  const { updateUser } = useAuth();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  const [form, setForm] = useState({
    name: '',
    phone: '',
    department: '',
    rollNumber: '',
    registrationYear: '',
    academicSession: '',
    semester: '',
    employeeId: '',
    designation: '',
    qualification: '',
  });
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);

  const syncForm = (u) => {
    setForm({
      name: u.name || '',
      phone: u.phone || '',
      department: u.department || '',
      rollNumber: u.rollNumber || '',
      registrationYear: u.registrationYear ? String(u.registrationYear) : '',
      academicSession: u.academicSession || '',
      semester: u.semester || '',
      employeeId: u.employeeId || '',
      designation: u.designation || '',
      qualification: u.qualification || '',
    });
  };

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const { data } = await api.get('/auth/me');
        setProfile(data.data);
        syncForm(data.data);
      } catch {
        toast('Failed to load profile.', 'danger');
      } finally {
        setLoading(false);
      }
    };
    fetchProfile();
  }, []);

  const handleFieldChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleProfileSave = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) {
      toast('Full name cannot be empty.', 'danger');
      return;
    }
    setSavingProfile(true);
    try {
      const payload = {
        name: form.name.trim(),
        phone: form.phone.trim(),
        department: form.department.trim(),
        rollNumber: form.rollNumber.trim(),
      };
      if (profile.role === 'student') {
        payload.registrationYear = form.registrationYear ? Number(form.registrationYear) : '';
        payload.academicSession = form.academicSession.trim();
        payload.semester = form.semester.trim();
      } else if (profile.role === 'teacher') {
        payload.employeeId = form.employeeId.trim();
        payload.designation = form.designation.trim();
        payload.qualification = form.qualification.trim();
      }

      const { data } = await api.put('/auth/profile', payload);
      const updated = data.data;
      setProfile(updated);
      syncForm(updated);
      updateUser({ name: updated.name, rollNumber: updated.rollNumber || null });
      toast('Profile updated successfully!', 'success');
    } catch (err) {
      toast(err.response?.data?.message || 'Failed to update profile.', 'danger');
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordSave = async (e) => {
    e.preventDefault();
    if (!currentPassword) {
      toast('Enter your current password.', 'danger');
      return;
    }
    if (newPassword.length < 6) {
      toast('New password must be at least 6 characters.', 'danger');
      return;
    }
    if (newPassword !== confirmPassword) {
      toast('New passwords do not match.', 'danger');
      return;
    }

    setSavingPassword(true);
    try {
      await api.put('/auth/profile', { currentPassword, newPassword });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      toast('Password updated successfully!', 'success');
    } catch (err) {
      toast(err.response?.data?.message || 'Failed to update password.', 'danger');
    } finally {
      setSavingPassword(false);
    }
  };

  if (loading) return <LoadingSpinner message="Loading profile..." />;
  if (!profile) return null;

  const meta = ROLE_META[profile.role] || { label: profile.role, icon: <User size={14} />, badgeClass: 'badge-secondary' };

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1 className="page-title"><User size={24} /> My Profile</h1>
          <p className="page-subtitle">View and manage your account details</p>
        </div>
      </div>

      {/* Account Overview */}
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div className="card-header">
          <h2 className="card-title">Account Overview</h2>
          <span className={`badge ${meta.badgeClass}`}>
            {meta.icon} {meta.label}
          </span>
        </div>

        <div className="form-row">
          <div>
            <div style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>Full Name</div>
            <div style={{ fontWeight: 600, marginBottom: '0.75rem' }}>{profile.name}</div>
          </div>
          <div>
            <div style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>Email Address</div>
            <div style={{ fontWeight: 600, marginBottom: '0.75rem' }}>{profile.email}</div>
          </div>
        </div>

        <div className="form-row">
          <div>
            <div style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>Contact Number</div>
            <div style={{ fontWeight: 600, marginBottom: '0.75rem' }}>{profile.phone || 'Not set'}</div>
          </div>
          <div>
            <div style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>Department</div>
            <div style={{ fontWeight: 600, marginBottom: '0.75rem' }}>{profile.department || 'Not set'}</div>
          </div>
        </div>

        {profile.role === 'student' && (
          <div className="form-row">
            <div>
              <div style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>University Roll Number</div>
              <div style={{ fontWeight: 600, marginBottom: '0.75rem' }}>{profile.rollNumber || 'Not set'}</div>
            </div>
            <div>
              <div style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>Registration Year / Session / Semester</div>
              <div style={{ fontWeight: 600, marginBottom: '0.75rem' }}>
                {[profile.registrationYear, profile.academicSession, profile.semester ? `Sem ${profile.semester}` : null]
                  .filter(Boolean)
                  .join(' · ') || 'Not set'}
              </div>
            </div>
          </div>
        )}

        {profile.role === 'teacher' && (
          <div className="form-row">
            <div>
              <div style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>Faculty / Employee ID</div>
              <div style={{ fontWeight: 600, marginBottom: '0.75rem' }}>{profile.employeeId || 'Not set'}</div>
            </div>
            <div>
              <div style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>Designation & Qualification</div>
              <div style={{ fontWeight: 600, marginBottom: '0.75rem' }}>
                {[profile.designation, profile.qualification].filter(Boolean).join(' · ') || 'Not set'}
              </div>
            </div>
          </div>
        )}

        <div className="form-row">
          <div>
            <div style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>Account Status</div>
            <div style={{ marginBottom: '0.75rem' }}>
              <span className={`badge ${profile.isApproved ? 'badge-success' : 'badge-warning'}`}>
                {profile.isApproved ? 'Active / Approved' : 'Pending Approval'}
              </span>
            </div>
          </div>
          <div>
            <div style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>Member Since</div>
            <div style={{ fontWeight: 600, marginBottom: '0.75rem' }}>
              {profile.createdAt ? new Date(profile.createdAt).toLocaleDateString() : '—'}
            </div>
          </div>
        </div>

        {profile.role === 'student' && (
          <div style={{ marginTop: '0.5rem', paddingTop: '1rem', borderTop: '1px solid var(--border-color)' }}>
            <div style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginBottom: '0.5rem' }}>
              Enrolled Courses ({profile.enrolledCourses?.length || 0})
            </div>
            {profile.enrolledCourses?.length ? (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                {profile.enrolledCourses.map((c) => (
                  <span key={c._id} className="badge badge-primary">
                    {c.code} — {c.name}
                  </span>
                ))}
              </div>
            ) : (
              <span style={{ color: 'var(--text-muted)' }}>No courses enrolled yet.</span>
            )}
          </div>
        )}
      </div>

      {/* Edit Profile Details */}
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div className="card-header">
          <h2 className="card-title">Edit Profile Details</h2>
        </div>
        <form onSubmit={handleProfileSave}>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label" htmlFor="profile-name">Full Name</label>
              <input
                id="profile-name" name="name" type="text"
                className="form-control"
                value={form.name} onChange={handleFieldChange} required
              />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="profile-phone">Contact Number</label>
              <input
                id="profile-phone" name="phone" type="tel"
                className="form-control"
                value={form.phone} onChange={handleFieldChange} placeholder="e.g. +91 9876543210"
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label" htmlFor="profile-department">Department</label>
              <input
                id="profile-department" name="department" type="text"
                className="form-control"
                value={form.department} onChange={handleFieldChange} placeholder="e.g. CSE"
              />
            </div>
            {profile.role === 'student' && (
              <div className="form-group">
                <label className="form-label" htmlFor="profile-roll">University Roll Number</label>
                <input
                  id="profile-roll" name="rollNumber" type="text"
                  className="form-control"
                  value={form.rollNumber} onChange={handleFieldChange} placeholder="e.g. 13000124136"
                />
              </div>
            )}
            {profile.role === 'teacher' && (
              <div className="form-group">
                <label className="form-label" htmlFor="profile-emp">Faculty / Employee ID</label>
                <input
                  id="profile-emp" name="employeeId" type="text"
                  className="form-control"
                  value={form.employeeId} onChange={handleFieldChange} placeholder="e.g. FAC-104"
                />
              </div>
            )}
          </div>

          {profile.role === 'student' && (
            <div className="form-row">
              <div className="form-group">
                <label className="form-label" htmlFor="profile-regyear">Registration Year</label>
                <input
                  id="profile-regyear" name="registrationYear" type="number" min="1990" max="2100"
                  className="form-control"
                  value={form.registrationYear} onChange={handleFieldChange} placeholder="e.g. 2024"
                />
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="profile-session">Current Academic Session</label>
                <input
                  id="profile-session" name="academicSession" type="text"
                  className="form-control"
                  value={form.academicSession} onChange={handleFieldChange} placeholder="e.g. 2026-27"
                />
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="profile-sem">Current Semester</label>
                <input
                  id="profile-sem" name="semester" type="text"
                  className="form-control"
                  value={form.semester} onChange={handleFieldChange} placeholder="e.g. 5th"
                />
              </div>
            </div>
          )}

          {profile.role === 'teacher' && (
            <div className="form-row">
              <div className="form-group">
                <label className="form-label" htmlFor="profile-desig">Designation</label>
                <input
                  id="profile-desig" name="designation" type="text"
                  className="form-control"
                  value={form.designation} onChange={handleFieldChange} placeholder="e.g. Assistant Professor"
                />
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="profile-qual">Qualification</label>
                <input
                  id="profile-qual" name="qualification" type="text"
                  className="form-control"
                  value={form.qualification} onChange={handleFieldChange} placeholder="e.g. M.Tech, Ph.D."
                />
              </div>
            </div>
          )}

          <button type="submit" className="btn btn-primary" disabled={savingProfile}>
            {savingProfile ? 'Saving...' : 'Save Changes'}
          </button>
        </form>
      </div>

      {/* Change Password */}
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Change Password</h2>
        </div>
        <form onSubmit={handlePasswordSave}>
          <div className="form-group" style={{ maxWidth: 360 }}>
            <label className="form-label" htmlFor="current-password">Current Password</label>
            <input
              id="current-password"
              type="password"
              className="form-control"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              autoComplete="current-password"
            />
          </div>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label" htmlFor="new-password">New Password</label>
              <input
                id="new-password"
                type="password"
                className="form-control"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Min 6 characters"
                autoComplete="new-password"
              />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="confirm-password">Confirm New Password</label>
              <input
                id="confirm-password"
                type="password"
                className="form-control"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Repeat new password"
                autoComplete="new-password"
              />
            </div>
          </div>
          <button type="submit" className="btn btn-secondary" disabled={savingPassword}>
            {savingPassword ? 'Updating...' : 'Update Password'}
          </button>
        </form>
      </div>
    </div>
  );
}
