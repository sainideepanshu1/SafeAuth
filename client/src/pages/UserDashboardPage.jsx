import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { DashboardLayout } from '../components/DashboardLayout.jsx';
import { EventBadge } from '../components/EventBadge.jsx';
import { AlertBanner } from '../components/AlertBanner.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { apiRequest } from '../utils/api.js';
import { formatDate, formatDateTime } from '../utils/formatters.js';

export function UserDashboardPage() {
  const { user } = useAuth();
  const [activityData, setActivityData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let mounted = true;

    async function loadDashboard() {
      try {
        const data = await apiRequest('/user/activity?limit=15');
        if (mounted) {
          setActivityData(data);
        }
      } catch (err) {
        if (mounted) {
          setError(err.message || 'Failed to load dashboard data.');
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    }

    loadDashboard();
    return () => {
      mounted = false;
    };
  }, []);

  const summary = activityData?.summary || {
    successfulLogins: 0,
    failedLogins: 0,
    passwordChanges: 0,
    logouts: 0,
  };
  const recentEvents = activityData?.events || [];
  const failedAttempts = recentEvents.filter((item) => item.event === 'LOGIN_FAILED');

  return (
    <DashboardLayout
      title={`Welcome back, ${user?.name || 'User'}`}
      subtitle="Overview of your account status and recent security events."
    >
      <AlertBanner type="error" message={error} onClose={() => setError('')} />

      {loading ? (
        <div className="card loading-state">Loading your dashboard...</div>
      ) : (
        <>
          <div className="stats-grid">
            <div className="card stat-card">
              <p className="stat-label">Account Status</p>
              <p className="stat-value">
                <span className={`badge ${user?.isActive ? 'badge-success' : 'badge-danger'}`}>
                  {user?.isActive ? 'Active' : 'Disabled'}
                </span>
              </p>
            </div>
            <div className="card stat-card">
              <p className="stat-label">Successful Logins</p>
              <p className="stat-value">{summary.successfulLogins}</p>
            </div>
            <div className="card stat-card">
              <p className="stat-label">Failed Login Attempts</p>
              <p className="stat-value">{summary.failedLogins}</p>
            </div>
            <div className="card stat-card">
              <p className="stat-label">Password Changes</p>
              <p className="stat-value">{summary.passwordChanges}</p>
            </div>
          </div>

          <div className="two-col-grid">
            <section className="card">
              <div className="card-header">
                <h2>Account Information</h2>
                <Link to="/profile" className="text-link">
                  View Profile
                </Link>
              </div>
              <dl className="info-list">
                <div className="info-row">
                  <dt>Full Name</dt>
                  <dd>{user?.name}</dd>
                </div>
                <div className="info-row">
                  <dt>Email</dt>
                  <dd>{user?.email}</dd>
                </div>
                <div className="info-row">
                  <dt>Role</dt>
                  <dd className="capitalize">{user?.role}</dd>
                </div>
                <div className="info-row">
                  <dt>Member Since</dt>
                  <dd>{formatDate(user?.createdAt)}</dd>
                </div>
              </dl>
            </section>

            <section className="card">
              <div className="card-header">
                <h2>Recent Failed Login Attempts</h2>
                <Link to="/security" className="text-link">
                  Security Settings
                </Link>
              </div>
              {failedAttempts.length === 0 ? (
                <p className="empty-state">No failed login attempts recorded recently.</p>
              ) : (
                <ul className="compact-list">
                  {failedAttempts.slice(0, 5).map((item) => (
                    <li key={item._id} className="compact-list-item">
                      <div>
                        <EventBadge event={item.event} />
                        <span className="muted-inline">{item.ipAddress || 'Unknown IP'}</span>
                      </div>
                      <span className="muted-text">{formatDateTime(item.createdAt)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>

          <section className="card">
            <div className="card-header">
              <h2>Recent Security Activity</h2>
              <Link to="/activity" className="text-link">
                View Full History
              </Link>
            </div>
            {recentEvents.length === 0 ? (
              <p className="empty-state">No security activity recorded yet.</p>
            ) : (
              <div className="table-wrapper">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Event</th>
                      <th>Date &amp; Time</th>
                      <th>IP Address</th>
                      <th>Device / Browser</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recentEvents.slice(0, 8).map((item) => (
                      <tr key={item._id}>
                        <td>
                          <EventBadge event={item.event} />
                        </td>
                        <td>{formatDateTime(item.createdAt)}</td>
                        <td>{item.ipAddress || '-'}</td>
                        <td className="truncate-cell" title={item.userAgent || '-'}>
                          {item.userAgent || '-'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}
    </DashboardLayout>
  );
}
