import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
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

  const [form, setForm] = useState({ name: '', email: '', password: '', confirmPassword: '', role: 'student' });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  const validate = () => {
    const e = {};
    if (!form.name.trim()) e.name = 'Full name is required';
    if (!form.email) e.email = 'Email is required';
    else if (!/\S+@\S+\.\S+/.test(form.email)) e.email = 'Enter a valid email';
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
      const { password, name, email, role } = form;
      await register({ name, email, password, role });
      setSuccess(
        role === 'teacher'
          ? 'Account created! Waiting for admin approval before you can log in.'
          : 'Account created! You can now log in.'
      );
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
          {theme === 'light' ? '🌙 Dark' : '☀️ Light'}
        </button>
        <div className="auth-logo">
          <div style={{ fontSize: '3rem' }}>🎓</div>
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
            <label className="form-label" htmlFor="email">Email address</label>
            <input
              id="email" name="email" type="email"
              className={`form-control${errors.email ? ' is-invalid' : ''}`}
              value={form.email} onChange={handleChange} placeholder="you@example.com"
              autoComplete="email"
            />
            {errors.email && <span className="form-error">{errors.email}</span>}
          </div>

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

          <div className="form-group">
            <label className="form-label" htmlFor="role">I am a</label>
            <select
              id="role" name="role"
              className={`form-control${errors.role ? ' is-invalid' : ''}`}
              value={form.role} onChange={handleChange}
            >
              <option value="student">Student</option>
              <option value="teacher">Teacher (requires admin approval)</option>
            </select>
            {errors.role && <span className="form-error">{errors.role}</span>}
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
