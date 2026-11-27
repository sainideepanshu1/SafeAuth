import { useEffect, useState } from 'react';
import { DashboardLayout } from '../components/DashboardLayout.jsx';
import { EventBadge } from '../components/EventBadge.jsx';
import { AlertBanner } from '../components/AlertBanner.jsx';
import { apiRequest } from '../utils/api.js';
import { EVENT_OPTIONS, formatDateTime } from '../utils/formatters.js';

export function ActivityPage() {
  const [selectedEvent, setSelectedEvent] = useState('');
  const [events, setEvents] = useState([]);
  const [summary, setSummary] = useState({
    successfulLogins: 0,
    failedLogins: 0,
    passwordChanges: 0,
    logouts: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let mounted = true;

    async function loadActivity() {
      setLoading(true);
      setError('');
      try {
        const query = selectedEvent ? `?event=${encodeURIComponent(selectedEvent)}&limit=100` : '?limit=100';
        const data = await apiRequest(`/user/activity${query}`);
        if (mounted) {
          setEvents(data.events || []);
          if (data.summary) {
            setSummary(data.summary);
          }
        }
      } catch (err) {
        if (mounted) {
          setError(err.message || 'Failed to load activity history.');
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    }

    loadActivity();
    return () => {
      mounted = false;
    };
  }, [selectedEvent]);

  return (
    <DashboardLayout
      title="Security Activity"
      subtitle="Full audit trail of your logins, logouts, password updates, and failed attempts."
    >
      <AlertBanner type="error" message={error} onClose={() => setError('')} />

      <div className="stats-grid">
        <div className="card stat-card">
          <p className="stat-label">Logins</p>
          <p className="stat-value">{summary.successfulLogins}</p>
        </div>
        <div className="card stat-card">
          <p className="stat-label">Failed Attempts</p>
          <p className="stat-value">{summary.failedLogins}</p>
        </div>
        <div className="card stat-card">
          <p className="stat-label">Logouts</p>
          <p className="stat-value">{summary.logouts}</p>
        </div>
        <div className="card stat-card">
          <p className="stat-label">Password Changes</p>
          <p className="stat-value">{summary.passwordChanges}</p>
        </div>
      </div>

      <section className="card">
        <div className="toolbar">
          <h2>Activity History</h2>
          <div className="filter-group">
            <label htmlFor="user-event-filter">Event Type</label>
            <select
              id="user-event-filter"
              value={selectedEvent}
              onChange={(e) => setSelectedEvent(e.target.value)}
            >
              <option value="">All Events</option>
              {EVENT_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {loading ? (
          <p className="loading-state">Loading security activity...</p>
        ) : events.length === 0 ? (
          <p className="empty-state">No matching activity events found.</p>
        ) : (
          <div className="table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Event Type</th>
                  <th>Date &amp; Time</th>
                  <th>IP Address</th>
                  <th>User Agent</th>
                </tr>
              </thead>
              <tbody>
                {events.map((item) => (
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
    </DashboardLayout>
  );
}
