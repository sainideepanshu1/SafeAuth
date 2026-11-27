import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { AlertBanner } from '../components/AlertBanner.jsx';
import { apiRequest } from '../utils/api.js';

export function VerifyEmailPage() {
  const { user, loading: authLoading } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const [email, setEmail] = useState(location.state?.email || '');
  const [code, setCode] = useState('');
  const [infoMessage, setInfoMessage] = useState(location.state?.message || '');
  const [errorMessage, setErrorMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [resending, setResending] = useState(false);

  if (!authLoading && user) {
    return <Navigate to="/dashboard" replace />;
  }

  const handleVerifySubmit = async (event) => {
    event.preventDefault();
    setErrorMessage('');
    setInfoMessage('');

    const trimmedEmail = email.trim();
    const trimmedCode = code.trim();

    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setErrorMessage('Please enter a valid email address.');
      return;
    }

    if (!/^\d{6}$/.test(trimmedCode)) {
      setErrorMessage('Please enter the 6-digit verification code.');
      return;
    }

    setSubmitting(true);
    try {
      const response = await apiRequest('/auth/verify-email', {
        method: 'POST',
        body: {
          email: trimmedEmail,
          code: trimmedCode,
        },
      });
      navigate('/login', {
        state: {
          message: response.message || 'Email verified successfully. You can now log in.',
        },
      });
    } catch (error) {
      setErrorMessage(error.message || 'Verification failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResend = async () => {
    setErrorMessage('');
    setInfoMessage('');

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setErrorMessage('Please enter your email address first to resend the code.');
      return;
    }

    setResending(true);
    try {
      const response = await apiRequest('/auth/resend-verification', {
        method: 'POST',
        body: { email: trimmedEmail },
      });
      setInfoMessage(response.message);
    } catch (error) {
      setErrorMessage(error.message || 'Unable to resend verification code.');
    } finally {
      setResending(false);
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
          <h1>Verify Your Email</h1>
          <p>Enter the 6-digit verification code sent to your email address.</p>
        </div>

        <AlertBanner type="success" message={infoMessage} onClose={() => setInfoMessage('')} />
        <AlertBanner type="error" message={errorMessage} onClose={() => setErrorMessage('')} />

        <form onSubmit={handleVerifySubmit} noValidate>
          <div className="form-group">
            <label htmlFor="verify-email">Email Address</label>
            <input
              id="verify-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              autoComplete="email"
            />
          </div>

          <div className="form-group">
            <label htmlFor="verify-code">Verification Code</label>
            <input
              id="verify-code"
              type="text"
              inputMode="numeric"
              maxLength={6}
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
              placeholder="6-digit code"
              autoComplete="one-time-code"
            />
          </div>

          <button type="submit" className="btn btn-primary btn-full" disabled={submitting}>
            {submitting ? 'Verifying...' : 'Verify Email'}
          </button>
        </form>

        <div className="verify-actions">
          <button
            type="button"
            className="btn btn-secondary btn-full"
            onClick={handleResend}
            disabled={resending}
          >
            {resending ? 'Sending Code...' : 'Resend Verification Code'}
          </button>
        </div>

        <p className="auth-footer">
          Already verified? <Link to="/login">Log in</Link>
        </p>
      </div>
    </div>
  );
}
