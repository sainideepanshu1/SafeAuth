import { useEffect, useState, useCallback } from 'react';
import { DashboardLayout } from '../components/DashboardLayout.jsx';
import { AlertBanner } from '../components/AlertBanner.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { apiRequest } from '../utils/api.js';
import { formatDate, formatDateTime } from '../utils/formatters.js';

export function AdminUsersPage() {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');
  const [updatingId, setUpdatingId] = useState('');
  const [selectedUser, setSelectedUser] = useState(null);

  const loadUsers = useCallback(async (query = '') => {
    setLoading(true);
    setError('');
    try {
      const path = query ? `/admin/users?search=${encodeURIComponent(query)}` : '/admin/users';
      const data = await apiRequest(path);
      setUsers(data.users || []);
    } catch (err) {
      setError(err.message || 'Failed to load users.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadUsers('');
  }, [loadUsers]);

  const handleSearchSubmit = (event) => {
    event.preventDefault();
    loadUsers(searchTerm.trim());
  };

  const handleClearSearch = () => {
    setSearchTerm('');
    loadUsers('');
  };

  const handleToggleStatus = async (targetUser) => {
    setError('');
    setFeedback('');
    setUpdatingId(targetUser.id);
    try {
      const data = await apiRequest(`/admin/users/${targetUser.id}/status`, {
        method: 'PATCH',
        body: { isActive: !targetUser.isActive },
      });

      setUsers((prev) =>
        prev.map((item) => (item.id === targetUser.id ? data.user : item))
      );

      if (selectedUser && selectedUser.id === targetUser.id) {
        setSelectedUser(data.user);
      }

      setFeedback(data.message || 'User status updated.');
    } catch (err) {
      setError(err.message || 'Unable to update account status.');
    } finally {
      setUpdatingId('');
    }
  };

  return (
    <DashboardLayout
      title="User Management"
      subtitle="Search registered accounts, inspect user details, and activate or deactivate access."
    >
      <AlertBanner type="success" message={feedback} onClose={() => setFeedback('')} />
      <AlertBanner type="error" message={error} onClose={() => setError('')} />

      <section className="card">
        <div className="toolbar">
          <form className="search-form" onSubmit={handleSearchSubmit}>
            <input
              type="search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search by name or email..."
              aria-label="Search users"
            />
            <button type="submit" className="btn btn-primary">
              Search
            </button>
            {searchTerm && (
              <button type="button" className="btn btn-secondary" onClick={handleClearSearch}>
                Clear
              </button>
            )}
          </form>
          <span className="muted-text">
            Role modifications are disabled in this interface.
          </span>
        </div>

        {loading ? (
          <p className="loading-state">Loading users...</p>
        ) : users.length === 0 ? (
          <p className="empty-state">No users matched your search.</p>
        ) : (
          <div className="table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th>Status</th>
                  <th>Created</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map((item) => {
                  const isSelf = item.id === currentUser?.id;
                  return (
                    <tr key={item.id}>
                      <td>
                        {item.name} {isSelf && <span className="muted-inline">(You)</span>}
                      </td>
                      <td>{item.email}</td>
                      <td>
                        <span
                          className={`badge ${item.role === 'admin' ? 'badge-info' : 'badge-neutral'}`}
                        >
                          {item.role}
                        </span>
                      </td>
                      <td>
                        <span
                          className={`badge ${item.isActive ? 'badge-success' : 'badge-danger'}`}
                        >
                          {item.isActive ? 'Active' : 'Disabled'}
                        </span>
                      </td>
                      <td>{formatDate(item.createdAt)}</td>
                      <td>
                        <div className="action-buttons">
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => setSelectedUser(item)}
                          >
                            Details
                          </button>
                          <button
                            type="button"
                            className={`btn btn-sm ${item.isActive ? 'btn-danger' : 'btn-primary'}`}
                            disabled={isSelf || updatingId === item.id}
                            onClick={() => handleToggleStatus(item)}
                            title={
                              isSelf
                                ? 'You cannot change your own account status'
                                : undefined
                            }
                          >
                            {updatingId === item.id
                              ? 'Saving...'
                              : item.isActive
                              ? 'Deactivate'
                              : 'Activate'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {selectedUser && (
        <div className="modal-backdrop" onClick={() => setSelectedUser(null)}>
          <div
            className="card modal-card"
            role="dialog"
            aria-modal="true"
            aria-labelledby="user-details-title"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="card-header">
              <h2 id="user-details-title">User Details</h2>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setSelectedUser(null)}
              >
                Close
              </button>
            </div>
            <dl className="info-list">
              <div className="info-row">
                <dt>User ID</dt>
                <dd className="mono-text">{selectedUser.id}</dd>
              </div>
              <div className="info-row">
                <dt>Full Name</dt>
                <dd>{selectedUser.name}</dd>
              </div>
              <div className="info-row">
                <dt>Email</dt>
                <dd>{selectedUser.email}</dd>
              </div>
              <div className="info-row">
                <dt>Role</dt>
                <dd className="capitalize">{selectedUser.role}</dd>
              </div>
              <div className="info-row">
                <dt>Status</dt>
                <dd>{selectedUser.isActive ? 'Active' : 'Disabled'}</dd>
              </div>
              <div className="info-row">
                <dt>Created At</dt>
                <dd>{formatDateTime(selectedUser.createdAt)}</dd>
              </div>
              <div className="info-row">
                <dt>Last Updated</dt>
                <dd>{formatDateTime(selectedUser.updatedAt)}</dd>
              </div>
            </dl>
            <p className="muted-text modal-note">
              User roles cannot be modified through this management screen.
            </p>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
