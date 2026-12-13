import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { GraduationCap, Moon, Sun } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import Alert from '../../components/Alert';
import LoadingSpinner from '../../components/LoadingSpinner';

/**
 * Register page — name, email, password, role selection.
 */
export default function Register() {
  const { register } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    department: '',
    rollNumber: '',
    registrationYear: '',
    academicSession: '',
    semester: '',
    employeeId: '',
    designation: '',
    qualification: '',
    password: '',
    confirmPassword: '',
    role: 'student',
  });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  const validate = () => {
    const e = {};
    if (!form.name.trim()) e.name = 'Full name is required';
    if (form.email.trim() && !/\S+@\S+\.\S+/.test(form.email.trim())) e.email = 'Enter a valid email';
    if (form.role === 'student' && !form.rollNumber.trim()) {
      e.rollNumber = 'University roll number is required';
    }
    if (form.role === 'teacher' && !form.email.trim() && !form.rollNumber.trim()) {
      e.email = 'Email is required for teachers';
    }
    if (form.phone && form.phone.trim().length < 7) e.phone = 'Enter a valid contact number';
    if (form.role === 'student' && form.registrationYear) {
      const yr = Number(form.registrationYear);
      if (isNaN(yr) || yr < 1990 || yr > 2100) e.registrationYear = 'Enter a valid year';
    }
    if (!form.password) e.password = 'Password is required';
    else if (form.password.length < 6) e.password = 'Password must be at least 6 characters';
    if (form.confirmPassword !== form.password) e.confirmPassword = 'Passwords do not match';
    if (!form.role) e.role = 'Please select a role';
    return e;
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((f) => ({ ...f, [name]: value }));
    setErrors((er) => ({ ...er, [name]: '' }));
    setServerError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const e2 = validate();
    if (Object.keys(e2).length) { setErrors(e2); return; }
    setLoading(true);
    try {
      const {
        password,
        name,
        email,
        phone,
        department,
        rollNumber,
        registrationYear,
        academicSession,
        semester,
        employeeId,
        designation,
        qualification,
        role,
      } = form;
      await register({
        name,
        ...(email.trim() ? { email: email.trim() } : {}),
        password,
        role,
        ...(phone.trim() ? { phone: phone.trim() } : {}),
        ...(department.trim() ? { department: department.trim() } : {}),
        ...(role === 'student' && rollNumber.trim() ? { rollNumber: rollNumber.trim() } : {}),
        ...(role === 'student' && registrationYear ? { registrationYear: Number(registrationYear) } : {}),
        ...(role === 'student' && academicSession.trim() ? { academicSession: academicSession.trim() } : {}),
        ...(role === 'student' && semester.trim() ? { semester: semester.trim() } : {}),
        ...(role === 'teacher' && employeeId.trim() ? { employeeId: employeeId.trim() } : {}),
        ...(role === 'teacher' && designation.trim() ? { designation: designation.trim() } : {}),
        ...(role === 'teacher' && qualification.trim() ? { qualification: qualification.trim() } : {}),
      });
      setSuccess('Account created! Waiting for admin approval before you can log in.');
      setTimeout(() => navigate('/login'), 2500);
    } catch (err) {
      setServerError(err.response?.data?.message || 'Registration failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-wrapper">
      <div className="auth-card" style={{ position: 'relative' }}>
        <button
          type="button"
          className="navbar-toggle-btn"
          onClick={toggleTheme}
          title="Toggle light/dark mode"
          style={{ position: 'absolute', top: '1rem', right: '1rem' }}
        >
          {theme === 'light' ? <><Moon size={15} /> Dark</> : <><Sun size={15} /> Light</>}
        </button>
        <div className="auth-logo">
          <div style={{ display: 'flex', justifyContent: 'center', color: 'var(--primary)', marginBottom: '0.25rem' }}>
            <GraduationCap size={44} />
          </div>
          <h1>SCMS</h1>
          <p>Create your account</p>
        </div>

        {serverError && <Alert type="danger" message={serverError} />}
        {success && <Alert type="success" message={success} />}

        <form onSubmit={handleSubmit} noValidate>
          <div className="form-group">
            <label className="form-label" htmlFor="name">Full Name</label>
            <input
              id="name" name="name" type="text"
              className={`form-control${errors.name ? ' is-invalid' : ''}`}
              value={form.name} onChange={handleChange} placeholder="John Doe"
            />
            {errors.name && <span className="form-error">{errors.name}</span>}
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="email">
              Email address {form.role === 'student' && <span style={{ color: 'var(--text-muted)', fontWeight: 400 }}>(optional)</span>}
            </label>
            <input
              id="email" name="email" type="email"
              className={`form-control${errors.email ? ' is-invalid' : ''}`}
              value={form.email} onChange={handleChange} placeholder="you@example.com"
              autoComplete="email"
            />
            {errors.email && <span className="form-error">{errors.email}</span>}
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="role">I am a</label>
            <select
              id="role" name="role"
              className={`form-control${errors.role ? ' is-invalid' : ''}`}
              value={form.role} onChange={handleChange}
            >
              <option value="student">Student (requires admin approval)</option>
              <option value="teacher">Teacher (requires admin approval)</option>
            </select>
            {errors.role && <span className="form-error">{errors.role}</span>}
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label" htmlFor="phone">Contact Number</label>
              <input
                id="phone" name="phone" type="tel"
                className={`form-control${errors.phone ? ' is-invalid' : ''}`}
                value={form.phone} onChange={handleChange} placeholder="e.g. +91 9876543210"
              />
              {errors.phone && <span className="form-error">{errors.phone}</span>}
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="department">Department</label>
              <input
                id="department" name="department" type="text"
                className="form-control"
                value={form.department} onChange={handleChange} placeholder="e.g. CSE"
              />
            </div>
          </div>

          {form.role === 'student' && (
            <>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label" htmlFor="rollNumber">University Roll Number *</label>
                  <input
                    id="rollNumber" name="rollNumber" type="text"
                    className={`form-control${errors.rollNumber ? ' is-invalid' : ''}`}
                    value={form.rollNumber} onChange={handleChange} placeholder="e.g. 13000124136"
                    required
                  />
                  {errors.rollNumber && <span className="form-error">{errors.rollNumber}</span>}
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="registrationYear">Registration Year</label>
                  <input
                    id="registrationYear" name="registrationYear" type="number"
                    min="1990" max="2100"
                    className={`form-control${errors.registrationYear ? ' is-invalid' : ''}`}
                    value={form.registrationYear} onChange={handleChange} placeholder="e.g. 2024"
                  />
                  {errors.registrationYear && <span className="form-error">{errors.registrationYear}</span>}
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label className="form-label" htmlFor="academicSession">Current Academic Session</label>
                  <input
                    id="academicSession" name="academicSession" type="text"
                    className="form-control"
                    value={form.academicSession} onChange={handleChange} placeholder="e.g. 2026-27"
                  />
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="semester">Current Semester</label>
                  <input
                    id="semester" name="semester" type="text"
                    className="form-control"
                    value={form.semester} onChange={handleChange} placeholder="e.g. 5th"
                  />
                </div>
              </div>
            </>
          )}

          {form.role === 'teacher' && (
            <>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label" htmlFor="employeeId">Faculty / Employee ID</label>
                  <input
                    id="employeeId" name="employeeId" type="text"
                    className="form-control"
                    value={form.employeeId} onChange={handleChange} placeholder="e.g. FAC-104"
                  />
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="designation">Designation</label>
                  <input
                    id="designation" name="designation" type="text"
                    className="form-control"
                    value={form.designation} onChange={handleChange} placeholder="e.g. Assistant Professor"
                  />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="qualification">Qualification</label>
                <input
                  id="qualification" name="qualification" type="text"
                  className="form-control"
                  value={form.qualification} onChange={handleChange} placeholder="e.g. M.Tech, Ph.D."
                />
              </div>
            </>
          )}

          <div className="form-row">
            <div className="form-group">
              <label className="form-label" htmlFor="password">Password</label>
              <input
                id="password" name="password" type="password"
                className={`form-control${errors.password ? ' is-invalid' : ''}`}
                value={form.password} onChange={handleChange} placeholder="Min 6 chars"
                autoComplete="new-password"
              />
              {errors.password && <span className="form-error">{errors.password}</span>}
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="confirmPassword">Confirm Password</label>
              <input
                id="confirmPassword" name="confirmPassword" type="password"
                className={`form-control${errors.confirmPassword ? ' is-invalid' : ''}`}
                value={form.confirmPassword} onChange={handleChange} placeholder="Repeat password"
                autoComplete="new-password"
              />
              {errors.confirmPassword && <span className="form-error">{errors.confirmPassword}</span>}
            </div>
          </div>

          <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: '0.5rem' }} disabled={loading}>
            {loading ? <LoadingSpinner size="sm" /> : 'Create Account'}
          </button>
        </form>

        <div className="auth-link">
          Already have an account? <Link to="/login">Sign in</Link>
        </div>
      </div>
    </div>
  );
}
