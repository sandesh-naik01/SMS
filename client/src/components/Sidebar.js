import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { useTheme } from '../context/ThemeContext';

export default function Sidebar({ items, activeTab, setActiveTab }) {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const avatarClass = `user-avatar avatar-${user?.role}`;
  const initial = user?.name?.[0]?.toUpperCase() || '?';

  return (
    <>
      {/* Mobile Toggle Burger Button */}
      <button 
        className="sidebar-mobile-toggle"
        onClick={() => setMobileOpen(!mobileOpen)}
        style={{
          position: 'fixed',
          bottom: '20px',
          right: '20px',
          zIndex: 1001,
          width: '50px',
          height: '50px',
          borderRadius: '50%',
          background: 'linear-gradient(135deg, var(--accent), var(--accent-purple))',
          border: 'none',
          color: '#060913',
          fontSize: '1.5rem',
          cursor: 'pointer',
          boxShadow: 'var(--shadow-neon)',
          display: 'none', // Shown only via media queries in CSS or inline style
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {mobileOpen ? '✕' : '☰'}
      </button>

      <div className={`sidebar ${mobileOpen ? 'active' : ''}`}>
        <div className="sidebar-logo">
          <h1>🎓 Student</h1>
          <p>Management System</p>
        </div>

        <nav className="sidebar-nav">
          {items.map(item => (
            <button
              key={item.id}
              className={`nav-item ${activeTab === item.id ? 'active' : ''}`}
              onClick={() => {
                setActiveTab(item.id);
                setMobileOpen(false); // Close on selection
              }}
            >
              <span className="nav-icon">{item.icon}</span>
              {item.label}
            </button>
          ))}
        </nav>

        <div className="sidebar-user">
          <div className={avatarClass}>{initial}</div>
          <div className="user-info">
            <strong>{user?.name}</strong>
            <span>{user?.role}</span>
          </div>
          <button className="theme-toggle-btn" onClick={toggleTheme} title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}>
            {theme === 'dark' ? '☀️' : '🌙'}
          </button>
          <button className="logout-btn" onClick={handleLogout} title="Logout">⎋</button>
        </div>
      </div>

      {/* CSS overlay injection for mobile */}
      <style>{`
        @media (max-width: 768px) {
          .sidebar-mobile-toggle {
            display: flex !important;
          }
          .sidebar {
            position: fixed !important;
            left: -270px !important;
            height: 100vh !important;
            box-shadow: var(--shadow-dark);
          }
          .sidebar.active {
            left: 0 !important;
          }
        }
      `}</style>
    </>
  );
}
