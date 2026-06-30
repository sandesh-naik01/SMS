import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const { login, loading } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      setError('Please enter a valid email address');
      return;
    }

    if (!password || password.length < 6) {
      setError('Password must be at least 6 characters');
      return;
    }

    const res = await login(email, password);
    if (res.success) {
      if (res.role === 'admin') navigate('/admin');
      else if (res.role === 'teacher') navigate('/teacher');
      else navigate('/student');
    } else {
      setError(res.message);
    }
  };

  return (
    <div className="login-page">
      <button className="login-theme-toggle" onClick={toggleTheme} title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}>
        {theme === 'dark' ? '☀️' : '🌙'}
      </button>
      <div className="login-bg-pattern" />
      <div className="login-card">
        <div className="login-logo">
          <div className="login-logo-icon">🎓</div>
          <h1>Student</h1>
          <p>Management System</p>
        </div>

        <form className="login-form" onSubmit={handleSubmit}>
          {error && <div className="error-msg">{error}</div>}

          <div className="form-group floating-group">
            <input
              type="email"
              placeholder=" "
              id="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              required
            />
            <label htmlFor="email">Email Address</label>
          </div>

          <div className="form-group floating-group">
            <input
              type="password"
              placeholder=" "
              id="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              required
            />
            <label htmlFor="password">Password</label>
          </div>

          <button className="login-btn" type="submit" disabled={loading}>
            {loading ? 'Verifying Credentials…' : 'Access Portal'}
          </button>
        </form>

        <div className="login-hint">
        </div>
      </div>
    </div>
  );
}
