import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { PasswordField } from '../components/PasswordField.jsx';
import { AlertBanner } from '../components/AlertBanner.jsx';

export function LoginPage() {
  const { user, loading: authLoading, login, sessionNotice, clearSessionNotice } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [unverifiedEmail, setUnverifiedEmail] = useState('');
  const [infoMessage, setInfoMessage] = useState(location.state?.message || '');
  const [submitting, setSubmitting] = useState(false);

  if (!authLoading && user) {
    return <Navigate to={user.role === 'admin' ? '/admin' : '/dashboard'} replace />;
  }

  const validateForm = () => {
    const errors = {};
    const trimmedEmail = email.trim();

    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      errors.email = 'Please enter a valid email address.';
    }

    if (!password) {
      errors.password = 'Password is required.';
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setServerError('');
    setUnverifiedEmail('');
    setInfoMessage('');
    clearSessionNotice();

    if (!validateForm()) {
      return;
    }

    setSubmitting(true);
    try {
      const response = await login({
        email: email.trim(),
        password,
      });
      if (response.user?.role === 'admin') {
        navigate('/admin');
      } else {
        navigate('/dashboard');
      }
    } catch (error) {
      setServerError(error.message || 'Unable to log in.');
      if (error.data?.requiresVerification) {
        setUnverifiedEmail(error.data.email || email.trim());
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card card">
        <div className="auth-header">
          <Link to="/" className="brand auth-brand">
            <span className="brand-dot" />
            <span>SafeAuth</span>
          </Link>
          <h1>Sign In</h1>
          <p>Access your SafeAuth security dashboard (one active device at a time).</p>
        </div>

        <AlertBanner type="success" message={infoMessage} onClose={() => setInfoMessage('')} />
        <AlertBanner
          type="error"
          message={serverError || sessionNotice}
          onClose={() => {
            setServerError('');
            clearSessionNotice();
          }}
        />

        {unverifiedEmail && (
          <div className="verify-link-box">
            <Link
              to="/verify-email"
              state={{ email: unverifiedEmail }}
              className="btn btn-secondary btn-full"
            >
              Verify Email Code
            </Link>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate>
          <div className="form-group">
            <label htmlFor="login-email">Email Address</label>
            <input
              id="login-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              autoComplete="email"
              className={fieldErrors.email ? 'input-error' : ''}
            />
            {fieldErrors.email && <p className="field-error">{fieldErrors.email}</p>}
          </div>

          <PasswordField
            id="login-password"
            label="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Enter your password"
            error={fieldErrors.password}
            autoComplete="current-password"
          />

          <button type="submit" className="btn btn-primary btn-full" disabled={submitting}>
            {submitting ? 'Signing In...' : 'Sign In'}
          </button>
        </form>

        <p className="auth-footer">
          Don&apos;t have an account? <Link to="/register">Register</Link>
        </p>
        <p className="auth-footer">
          Need to verify your email? <Link to="/verify-email">Enter verification code</Link>
        </p>
      </div>
    </div>
  );
}
