import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { DashboardLayout } from '../components/DashboardLayout.jsx';
import { EventBadge } from '../components/EventBadge.jsx';
import { AlertBanner } from '../components/AlertBanner.jsx';
import { apiRequest } from '../utils/api.js';
import { formatDateTime } from '../utils/formatters.js';

export function AdminDashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let mounted = true;

    async function loadAdminDashboard() {
      try {
        const result = await apiRequest('/admin/dashboard');
        if (mounted) {
          setData(result);
        }
      } catch (err) {
        if (mounted) {
          setError(err.message || 'Failed to load admin dashboard.');
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    }

    loadAdminDashboard();
    return () => {
      mounted = false;
    };
  }, []);

  const stats = data?.stats || {
    totalUsers: 0,
    activeUsers: 0,
    disabledUsers: 0,
    totalLoginAttempts: 0,
  };
  const recentEvents = data?.recentEvents || [];

  return (
    <DashboardLayout
      title="Admin Dashboard"
      subtitle="System-wide user metrics and recent security events."
    >
      <AlertBanner type="error" message={error} onClose={() => setError('')} />

      {loading ? (
        <div className="card loading-state">Loading admin metrics...</div>
      ) : (
        <>
          <div className="stats-grid">
            <div className="card stat-card">
              <p className="stat-label">Total Registered Users</p>
              <p className="stat-value">{stats.totalUsers}</p>
            </div>
            <div className="card stat-card">
              <p className="stat-label">Active Users</p>
              <p className="stat-value">{stats.activeUsers}</p>
            </div>
            <div className="card stat-card">
              <p className="stat-label">Disabled Users</p>
              <p className="stat-value">{stats.disabledUsers}</p>
            </div>
            <div className="card stat-card">
              <p className="stat-label">Total Login Attempts</p>
              <p className="stat-value">{stats.totalLoginAttempts}</p>
            </div>
          </div>

          <section className="card">
            <div className="card-header">
              <h2>Recent Security Events</h2>
              <div className="inline-links">
                <Link to="/admin/users" className="text-link">
                  Manage Users
                </Link>
                <Link to="/admin/logs" className="text-link">
                  View All Logs
                </Link>
              </div>
            </div>

            {recentEvents.length === 0 ? (
              <p className="empty-state">No security events recorded yet.</p>
            ) : (
              <div className="table-wrapper">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Event</th>
                      <th>Email</th>
                      <th>Date &amp; Time</th>
                      <th>IP Address</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recentEvents.map((item) => (
                      <tr key={item._id}>
                        <td>
                          <EventBadge event={item.event} />
                        </td>
                        <td>{item.email || '-'}</td>
                        <td>{formatDateTime(item.createdAt)}</td>
                        <td>{item.ipAddress || '-'}</td>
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
