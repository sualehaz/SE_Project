import React, { useState } from 'react';
import { Routes, Route, NavLink, useNavigate, Navigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import AdminRoutes from './sections/AdminRoutes';
import AdminStops from './sections/AdminStops';
import AdminBuses from './sections/AdminBuses';
import AdminOverview from './sections/AdminOverview';
import './AdminDashboard.css';

const AdminDashboard = () => {
  const { admin, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(true);

  const handleLogout = () => {
    logout();
    navigate('/admin/login');
  };

  const navItems = [
    { to: '/admin/dashboard', end: true, icon: '📊', label: 'Overview' },
    { to: '/admin/dashboard/routes', icon: '🗺️', label: 'Routes' },
    { to: '/admin/dashboard/stops', icon: '🚏', label: 'Stops' },
    { to: '/admin/dashboard/buses', icon: '🚌', label: 'Buses' },
  ];

  return (
    <div className="admin-layout">
      <aside className={`admin-sidebar ${sidebarOpen ? 'open' : 'collapsed'}`}>
        <div className="admin-sidebar-header">
          <div className="admin-logo">
            <span className="admin-logo-icon">🚌</span>
            {sidebarOpen && (
              <div className="admin-logo-text">
                <span className="admin-logo-title">BRT ADMIN</span>
                <span className="admin-logo-sub">Control Panel</span>
              </div>
            )}
          </div>
          <button className="sidebar-toggle" onClick={() => setSidebarOpen(!sidebarOpen)}>
            {sidebarOpen ? '◀' : '▶'}
          </button>
        </div>

        <nav className="admin-nav">
          {navItems.map(item => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) => `admin-nav-item ${isActive ? 'active' : ''}`}
            >
              <span className="nav-item-icon">{item.icon}</span>
              {sidebarOpen && <span className="nav-item-label">{item.label}</span>}
            </NavLink>
          ))}
        </nav>

        <div className="admin-sidebar-footer">
          {sidebarOpen && (
            <div className="admin-user">
              <div className="admin-user-avatar">{admin?.username?.[0]?.toUpperCase()}</div>
              <div className="admin-user-info">
                <div className="admin-user-name">{admin?.username}</div>
                <div className="admin-user-role">Administrator</div>
              </div>
            </div>
          )}
          <button className="logout-btn" onClick={handleLogout} title="Logout">
            <span>⏻</span>
            {sidebarOpen && ' Logout'}
          </button>
        </div>
      </aside>

      <main className="admin-main">
        <div className="admin-main-header">
          <a href="/" className="back-to-site">← Back to Site</a>
        </div>
        <div className="admin-main-content">
          <Routes>
            <Route index element={<AdminOverview />} />
            <Route path="routes" element={<AdminRoutes />} />
            <Route path="stops" element={<AdminStops />} />
            <Route path="buses" element={<AdminBuses />} />
            <Route path="*" element={<Navigate to="/admin/dashboard" replace />} />
          </Routes>
        </div>
      </main>
    </div>
  );
};

export default AdminDashboard;
