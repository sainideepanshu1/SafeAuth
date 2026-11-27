import { useState } from 'react';
import { Sidebar } from './Sidebar.jsx';

export function DashboardLayout({ title, subtitle, children }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="app-shell">
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <div className="main-area">
        <header className="mobile-topbar">
          <button
            type="button"
            className="menu-toggle-btn"
            onClick={() => setSidebarOpen(true)}
            aria-label="Open navigation"
          >
            Menu
          </button>
          <span className="mobile-brand">SafeAuth</span>
        </header>
        <main className="page-content">
          <div className="page-header">
            <h1>{title}</h1>
            {subtitle && <p className="page-subtitle">{subtitle}</p>}
          </div>
          {children}
        </main>
      </div>
    </div>
  );
}
