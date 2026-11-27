import { useEffect, useState } from 'react';
import { DashboardLayout } from '../components/DashboardLayout.jsx';
import { PasswordField } from '../components/PasswordField.jsx';
import { PasswordStrengthMeter } from '../components/PasswordStrengthMeter.jsx';
import { AlertBanner } from '../components/AlertBanner.jsx';
import { EventBadge } from '../components/EventBadge.jsx';
import { apiRequest } from '../utils/api.js';
import { validatePasswordPolicy } from '../utils/passwordUtils.js';
import { formatDateTime } from '../utils/formatters.js';

export function SecurityPage() {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [formSuccess, setFormSuccess] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [events, setEvents] = useState([]);
  const [loadingEvents, setLoadingEvents] = useState(true);
  const [eventsError, setEventsError] = useState('');

  const loadSecurityEvents = async () => {
    setLoadingEvents(true);
    setEventsError('');
    try {
      const data = await apiRequest('/user/activity?limit=50');
      setEvents(data.events || []);
    } catch (err) {
      setEventsError(err.message || 'Failed to load login activity.');
    } finally {
      setLoadingEvents(false);
    }
  };

  useEffect(() => {
    loadSecurityEvents();
  }, []);

  const validateForm = () => {
    const errors = {};
    if (!currentPassword) {
      errors.currentPassword = 'Current password is required.';
    }

    const newPassError = validatePasswordPolicy(newPassword);
    if (newPassError) {
      errors.newPassword = newPassError;
    } else if (newPassword === currentPassword) {
      errors.newPassword = 'New password must be different from your current password.';
    }

    if (confirmNewPassword !== newPassword) {
      errors.confirmNewPassword = 'New passwords do not match.';
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handlePasswordSubmit = async (event) => {
    event.preventDefault();
    setFormError('');
    setFormSuccess('');

    if (!validateForm()) {
      return;
    }

    setSubmitting(true);
    try {
      const data = await apiRequest('/auth/change-password', {
        method: 'POST',
        body: {
          currentPassword,
          newPassword,
        },
      });
      setFormSuccess(data.message || 'Password changed successfully. Your session was refreshed.');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
      setFieldErrors({});
      await loadSecurityEvents();
    } catch (err) {
      setFormError(err.message || 'Unable to change password.');
    } finally {
      setSubmitting(false);
    }
  };

  const recentLogins = events.filter((item) => item.event === 'LOGIN_SUCCESS').slice(0, 6);
  const failedLogins = events.filter((item) => item.event === 'LOGIN_FAILED').slice(0, 6);

  return (
    <DashboardLayout
      title="Security"
      subtitle="Manage your password and review recent login activity."
    >
      <div className="two-col-grid">
        <section className="card">
          <h2>Change Password</h2>
          <p className="muted-text section-intro">
            Passwords must be at least 12 characters long and at most 72 bytes. Changing your
            password invalidates older tokens and issues a fresh session cookie.
          </p>

          <AlertBanner type="success" message={formSuccess} onClose={() => setFormSuccess('')} />
          <AlertBanner type="error" message={formError} onClose={() => setFormError('')} />

          <form onSubmit={handlePasswordSubmit} noValidate>
            <PasswordField
              id="current-password"
              label="Current Password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder="Enter current password"
              error={fieldErrors.currentPassword}
              autoComplete="current-password"
            />

            <PasswordField
              id="new-password"
              label="New Password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Minimum 12 characters"
              error={fieldErrors.newPassword}
              autoComplete="new-password"
            />

            <PasswordStrengthMeter password={newPassword} />

            <PasswordField
              id="confirm-new-password"
              label="Confirm New Password"
              value={confirmNewPassword}
              onChange={(e) => setConfirmNewPassword(e.target.value)}
              placeholder="Re-enter new password"
              error={fieldErrors.confirmNewPassword}
              autoComplete="new-password"
            />

            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Updating Password...' : 'Update Password'}
            </button>
          </form>
        </section>

        <section className="card">
          <h2>Password &amp; Account Recommendations</h2>
          <ul className="recommendations-list">
            <li>
              <strong>Use a long passphrase:</strong> Length is more effective than hard-to-remember
              symbol patterns. Aim for 12 to 24+ characters (up to 72 UTF-8 bytes).
            </li>
            <li>
              <strong>Do not reuse passwords:</strong> Always use a unique password for each
              application or service.
            </li>
            <li>
              <strong>Review failed attempts:</strong> If you notice unexpected failed login attempts,
              change your password immediately.
            </li>
            <li>
              <strong>Single-device session active:</strong> SafeAuth allows one active device per
              account at a time. Logging in from another browser or device automatically ends your
              previous session.
            </li>
            <li>
              <strong>Log out on shared devices:</strong> Always click Log Out when finishing a
              session on a computer you do not own.
            </li>
          </ul>
        </section>
      </div>

      <AlertBanner type="error" message={eventsError} onClose={() => setEventsError('')} />

      <div className="two-col-grid">
        <section className="card">
          <h2>Recent Successful Logins</h2>
          {loadingEvents ? (
            <p className="loading-state">Loading login activity...</p>
          ) : recentLogins.length === 0 ? (
            <p className="empty-state">No successful logins recorded yet.</p>
          ) : (
            <div className="table-wrapper">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Status</th>
                    <th>Date &amp; Time</th>
                    <th>IP Address</th>
                  </tr>
                </thead>
                <tbody>
                  {recentLogins.map((item) => (
                    <tr key={item._id}>
                      <td>
                        <EventBadge event={item.event} />
                      </td>
                      <td>{formatDateTime(item.createdAt)}</td>
                      <td>{item.ipAddress || '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="card">
          <h2>Failed Login Attempt History</h2>
          {loadingEvents ? (
            <p className="loading-state">Loading failed login history...</p>
          ) : failedLogins.length === 0 ? (
            <p className="empty-state">No failed login attempts recorded.</p>
          ) : (
            <div className="table-wrapper">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Event</th>
                    <th>Date &amp; Time</th>
                    <th>IP Address</th>
                  </tr>
                </thead>
                <tbody>
                  {failedLogins.map((item) => (
                    <tr key={item._id}>
                      <td>
                        <EventBadge event={item.event} />
                      </td>
                      <td>{formatDateTime(item.createdAt)}</td>
                      <td>{item.ipAddress || '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </DashboardLayout>
  );
}
