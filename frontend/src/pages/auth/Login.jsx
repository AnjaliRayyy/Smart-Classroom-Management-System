import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { GraduationCap, Moon, Sun } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import Alert from '../../components/Alert';
import LoadingSpinner from '../../components/LoadingSpinner';

/**
 * Login page — email or university roll number + password form.
 */
export default function Login() {
  const { login } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();

  const [form, setForm] = useState({ identifier: '', password: '' });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [loading, setLoading] = useState(false);

  const validate = () => {
    const e = {};
    const idVal = form.identifier.trim();
    if (!idVal) e.identifier = 'Email or university roll number is required';
    else if (idVal.includes('@') && !/\S+@\S+\.\S+/.test(idVal)) e.identifier = 'Enter a valid email';
    if (!form.password) e.password = 'Password is required';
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
      await login(form.identifier.trim(), form.password);
      // AuthContext sets user; App.jsx will redirect based on role
      navigate('/');
    } catch (err) {
      setServerError(err.response?.data?.message || 'Login failed. Please try again.');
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
          <p>Smart Classroom Management System</p>
        </div>

        <h2 style={{ marginBottom: '1.5rem', fontSize: '1.2rem' }}>Sign in to your account</h2>

        {serverError && <Alert type="danger" message={serverError} onDismiss={() => setServerError('')} />}

        <form onSubmit={handleSubmit} noValidate>
          <div className="form-group">
            <label className="form-label" htmlFor="identifier">Email or University Roll Number</label>
            <input
              id="identifier"
              name="identifier"
              type="text"
              className={`form-control${errors.identifier ? ' is-invalid' : ''}`}
              value={form.identifier}
              onChange={handleChange}
              placeholder="you@example.com or 13000124136"
              autoComplete="username"
            />
            {errors.identifier && <span className="form-error">{errors.identifier}</span>}
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="password">Password</label>
            <input
              id="password"
              name="password"
              type="password"
              className={`form-control${errors.password ? ' is-invalid' : ''}`}
              value={form.password}
              onChange={handleChange}
              placeholder="••••••••"
              autoComplete="current-password"
            />
            {errors.password && <span className="form-error">{errors.password}</span>}
          </div>

          <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: '0.5rem' }} disabled={loading}>
            {loading ? <LoadingSpinner size="sm" /> : 'Sign In'}
          </button>
        </form>

        <div className="auth-link">
          Don't have an account? <Link to="/register">Register here</Link>
        </div>
      </div>
    </div>
  );
}
