import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import LoadingSpinner from '../components/LoadingSpinner';

export default function Dashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState({ totalEquipment: 0, availableEquipment: 0, myBookings: 0, pendingApprovals: 0 });
  const [recentBookings, setRecentBookings] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchData() {
      try {
        const [equipmentRes, myBookingsRes] = await Promise.all([
          api.get('/equipment'),
          api.get('/bookings/my'),
        ]);

        const equipment = equipmentRes.data;
        const myBookings = myBookingsRes.data;

        const statsData = {
          totalEquipment: equipment.length,
          availableEquipment: equipment.filter((e) => e.availableQuantity > 0).length,
          myBookings: myBookings.filter((b) => b.status === 'approved').length,
          pendingApprovals: 0,
        };

        let allBookings = myBookings;

        // If admin/staff, also get all pending bookings
        if (user?.role === 'admin' || user?.role === 'staff') {
          try {
            const allBookingsRes = await api.get('/bookings?status=pending');
            statsData.pendingApprovals = allBookingsRes.data.length;
            allBookings = allBookingsRes.data;
          } catch (e) {
            // Silently handle if not authorized
          }
        }

        setStats(statsData);
        setRecentBookings(allBookings.slice(0, 5));
      } catch (err) {
        console.error('Dashboard fetch error:', err);
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, [user]);

  if (loading) return <LoadingSpinner />;

  return (
    <div className="container">
      <div className="page-header">
        <h1>Welcome, {user?.name} 👋</h1>
        <p>Here's your CampusGear overview</p>
      </div>

      <div className="stats-grid">
        <div className="card stat-card">
          <div className="stat-value">{stats.totalEquipment}</div>
          <div className="stat-label">Total Equipment</div>
        </div>
        <div className="card stat-card">
          <div className="stat-value">{stats.availableEquipment}</div>
          <div className="stat-label">Available Items</div>
        </div>
        <div className="card stat-card">
          <div className="stat-value">{stats.myBookings}</div>
          <div className="stat-label">My Active Bookings</div>
        </div>
        {(user?.role === 'admin' || user?.role === 'staff') && (
          <div className="card stat-card">
            <div className="stat-value">{stats.pendingApprovals}</div>
            <div className="stat-label">Pending Approvals</div>
          </div>
        )}
      </div>

      <div style={{ display: 'flex', gap: '12px', marginBottom: '24px' }}>
        <Link to="/equipment" className="btn btn-primary">Browse Equipment</Link>
        {(user?.role === 'admin' || user?.role === 'staff') && (
          <Link to="/admin" className="btn btn-secondary">Manage Approvals</Link>
        )}
      </div>

      <div className="card">
        <h3 style={{ marginBottom: '16px' }}>
          {user?.role === 'admin' || user?.role === 'staff' ? 'Recent Pending Bookings' : 'My Recent Bookings'}
        </h3>
        {recentBookings.length === 0 ? (
          <p style={{ color: '#64748b' }}>No bookings yet.</p>
        ) : (
          <table className="bookings-table">
            <thead>
              <tr>
                <th>Equipment</th>
                <th>Requested By</th>
                <th>Dates</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {recentBookings.map((b) => (
                <tr key={b._id}>
                  <td>{b.equipmentName}</td>
                  <td>{b.requestedByName}</td>
                  <td>{new Date(b.borrowDate).toLocaleDateString()} – {new Date(b.returnDate).toLocaleDateString()}</td>
                  <td><span className={`status-badge status-${b.status}`}>{b.status}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
