import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { isAuthenticated, user, logout } = useAuth();
  const location = useLocation();

  const isActive = (path) => location.pathname === path ? 'active' : '';

  if (!isAuthenticated) return null;

  return (
    <nav className="navbar">
      <Link to="/dashboard" className="navbar-brand">
        🎓 CampusGear
      </Link>
      <div className="navbar-links">
        <Link to="/dashboard" className={isActive('/dashboard')}>Dashboard</Link>
        <Link to="/equipment" className={isActive('/equipment')}>Equipment</Link>
        <Link to="/my-bookings" className={isActive('/my-bookings')}>My Bookings</Link>
        {(user?.role === 'admin' || user?.role === 'staff') && (
          <Link to="/admin" className={isActive('/admin')}>Admin Panel</Link>
        )}
        <span style={{ color: 'rgba(255,255,255,0.7)', fontSize: '0.82rem', padding: '0 8px', fontWeight: 500 }}>
          {user?.name} ({user?.role})
        </span>
        <button onClick={logout}>Logout</button>
      </div>
    </nav>
  );
}
