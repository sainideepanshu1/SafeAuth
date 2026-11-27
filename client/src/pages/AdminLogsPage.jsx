import { useEffect, useState, useCallback } from 'react';
import { DashboardLayout } from '../components/DashboardLayout.jsx';
import { EventBadge } from '../components/EventBadge.jsx';
import { AlertBanner } from '../components/AlertBanner.jsx';
import { apiRequest } from '../utils/api.js';
import { EVENT_OPTIONS, formatDateTime } from '../utils/formatters.js';

export function AdminLogsPage() {
  const [eventFilter, setEventFilter] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadLogs = useCallback(async (selectedEvent, selectedDate) => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (selectedEvent) params.set('event', selectedEvent);
      if (selectedDate) params.set('date', selectedDate);
      const queryString = params.toString();
      const path = queryString ? `/admin/security-logs?${queryString}` : '/admin/security-logs';
      const data = await apiRequest(path);
      setLogs(data.logs || []);
    } catch (err) {
      setError(err.message || 'Failed to load security logs.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadLogs(eventFilter, dateFilter);
  }, [eventFilter, dateFilter, loadLogs]);

  const handleResetFilters = () => {
    setEventFilter('');
    setDateFilter('');
  };

  return (
    <DashboardLayout
      title="Security Logs"
      subtitle="Audit authentication and account status events across SafeAuth."
    >
      <AlertBanner type="error" message={error} onClose={() => setError('')} />

      <section className="card">
        <div className="toolbar logs-toolbar">
          <div className="filters-row">
            <div className="filter-group">
              <label htmlFor="admin-event-filter">Event Type</label>
              <select
                id="admin-event-filter"
                value={eventFilter}
                onChange={(e) => setEventFilter(e.target.value)}
              >
                <option value="">All Events</option>
                {EVENT_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="filter-group">
              <label htmlFor="admin-date-filter">Date (UTC)</label>
              <input
                id="admin-date-filter"
                type="date"
                value={dateFilter}
                onChange={(e) => setDateFilter(e.target.value)}
              />
            </div>
          </div>

          {(eventFilter || dateFilter) && (
            <button type="button" className="btn btn-secondary" onClick={handleResetFilters}>
              Reset Filters
            </button>
          )}
        </div>

        {loading ? (
          <p className="loading-state">Loading security logs...</p>
        ) : logs.length === 0 ? (
          <p className="empty-state">No security logs matched the selected filters.</p>
        ) : (
          <div className="table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Event</th>
                  <th>Email</th>
                  <th>User ID</th>
                  <th>Date &amp; Time</th>
                  <th>IP Address</th>
                  <th>User Agent</th>
                </tr>
              </thead>
              <tbody>
                {logs.map((item) => (
                  <tr key={item._id}>
                    <td>
                      <EventBadge event={item.event} />
                    </td>
                    <td>{item.email || '-'}</td>
                    <td className="mono-text">{item.userId || '-'}</td>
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
