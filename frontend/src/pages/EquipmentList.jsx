import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import LoadingSpinner from '../components/LoadingSpinner';

const CATEGORIES = ['all', 'laptop', 'projector', 'lab-kit', 'sports', 'camera', 'arduino', 'other'];

export default function EquipmentList() {
  const [equipment, setEquipment] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const [showAvailable, setShowAvailable] = useState(false);

  useEffect(() => {
    async function fetchEquipment() {
      try {
        const params = {};
        if (category !== 'all') params.category = category;
        if (showAvailable) params.available = 'true';
        if (search.trim()) params.search = search.trim();
        const res = await api.get('/equipment', { params });
        setEquipment(res.data);
      } catch (err) {
        console.error('Error fetching equipment:', err);
      } finally {
        setLoading(false);
      }
    }
    setLoading(true);
    const debounce = setTimeout(fetchEquipment, 300);
    return () => clearTimeout(debounce);
  }, [search, category, showAvailable]);

  if (loading && equipment.length === 0) return <LoadingSpinner />;

  return (
    <div className="container">
      <div className="page-header">
        <h1>Equipment Catalog</h1>
        <p>Browse and request campus equipment</p>
      </div>

      <div className="filter-bar">
        <input
          type="text"
          placeholder="Search equipment..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select value={category} onChange={(e) => setCategory(e.target.value)}>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>{c === 'all' ? 'All Categories' : c.charAt(0).toUpperCase() + c.slice(1)}</option>
          ))}
        </select>
        <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.9rem', cursor: 'pointer' }}>
          <input type="checkbox" checked={showAvailable} onChange={(e) => setShowAvailable(e.target.checked)} />
          Available only
        </label>
      </div>

      {equipment.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '40px' }}>
          <p style={{ color: '#64748b' }}>No equipment found matching your criteria.</p>
        </div>
      ) : (
        <div className="equipment-grid">
          {equipment.map((item) => (
            <div key={item._id} className="card equipment-card">
              <span className="category-badge">{item.category}</span>
              <span className={`condition-badge condition-${item.condition}`}>{item.condition}</span>
              <h3>{item.name}</h3>
              {item.description && <p style={{ fontSize: '0.85rem', color: '#64748b', margin: '6px 0' }}>{item.description}</p>}
              <div className="quantity-info">
                <strong>{item.availableQuantity}</strong> / {item.totalQuantity} available
              </div>
              <div style={{ display: 'flex', gap: '8px', marginTop: '12px' }}>
                <Link to={`/equipment/${item._id}`} className="btn btn-secondary btn-sm">Details</Link>
                {item.availableQuantity > 0 && (
                  <Link to={`/equipment/${item._id}/book`} className="btn btn-primary btn-sm">Request</Link>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
