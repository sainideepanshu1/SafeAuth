import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export function Sidebar({ isOpen, onClose }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <>
      {isOpen && <div className="sidebar-backdrop" onClick={onClose} />}
      <aside className={`sidebar ${isOpen ? 'sidebar-open' : ''}`}>
        <div className="sidebar-header">
          <div className="brand">
            <span className="brand-dot" />
            <span>SafeAuth</span>
          </div>
          <button
            type="button"
            className="sidebar-close-btn"
            onClick={onClose}
            aria-label="Close navigation"
          >
            x
          </button>
        </div>

        <div className="sidebar-user-box">
          <p className="sidebar-user-name">{user?.name}</p>
          <p className="sidebar-user-email">{user?.email}</p>
          <span className={`badge ${user?.role === 'admin' ? 'badge-info' : 'badge-neutral'}`}>
            {user?.role === 'admin' ? 'Administrator' : 'Standard User'}
          </span>
        </div>

        <nav className="sidebar-nav">
          <p className="nav-section-title">Account</p>
          <NavLink to="/dashboard" className="nav-link" onClick={onClose}>
            Dashboard
          </NavLink>
          <NavLink to="/profile" className="nav-link" onClick={onClose}>
            Profile
          </NavLink>
          <NavLink to="/security" className="nav-link" onClick={onClose}>
            Security
          </NavLink>
          <NavLink to="/activity" className="nav-link" onClick={onClose}>
            Activity Log
          </NavLink>

          {user?.role === 'admin' && (
            <>
              <p className="nav-section-title">Administration</p>
              <NavLink to="/admin" end className="nav-link" onClick={onClose}>
                Admin Dashboard
              </NavLink>
              <NavLink to="/admin/users" className="nav-link" onClick={onClose}>
                User Management
              </NavLink>
              <NavLink to="/admin/logs" className="nav-link" onClick={onClose}>
                Security Logs
              </NavLink>
            </>
          )}
        </nav>

        <div className="sidebar-footer">
          <button type="button" className="btn btn-secondary btn-full" onClick={handleLogout}>
            Log Out
          </button>
        </div>
      </aside>
    </>
  );
}
