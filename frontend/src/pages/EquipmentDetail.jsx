import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import api from '../services/api';
import LoadingSpinner from '../components/LoadingSpinner';

export default function EquipmentDetail() {
  const { id } = useParams();
  const [equipment, setEquipment] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function fetchEquipment() {
      try {
        const res = await api.get(`/equipment/${id}`);
        setEquipment(res.data);
      } catch (err) {
        setError(err.response?.data?.error || 'Failed to load equipment details');
      } finally {
        setLoading(false);
      }
    }
    fetchEquipment();
  }, [id]);

  if (loading) return <LoadingSpinner />;
  if (error) return <div className="container"><div className="alert alert-error">{error}</div></div>;
  if (!equipment) return null;

  return (
    <div className="container">
      <div className="page-header">
        <Link to="/equipment" style={{ fontSize: '0.9rem', color: '#64748b' }}>← Back to Equipment</Link>
        <h1 style={{ marginTop: '8px' }}>{equipment.name}</h1>
      </div>

      <div className="card" style={{ maxWidth: '600px' }}>
        <div style={{ marginBottom: '16px' }}>
          <span className="category-badge">{equipment.category}</span>
          <span className={`condition-badge condition-${equipment.condition}`}>{equipment.condition}</span>
        </div>

        {equipment.description && (
          <p style={{ marginBottom: '16px', color: '#475569' }}>{equipment.description}</p>
        )}

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '20px' }}>
          <div>
            <div style={{ fontSize: '0.8rem', color: '#94a3b8' }}>Total Quantity</div>
            <div style={{ fontSize: '1.4rem', fontWeight: '700' }}>{equipment.totalQuantity}</div>
          </div>
          <div>
            <div style={{ fontSize: '0.8rem', color: '#94a3b8' }}>Available</div>
            <div style={{ fontSize: '1.4rem', fontWeight: '700', color: equipment.availableQuantity > 0 ? '#06d6a0' : '#ef476f' }}>
              {equipment.availableQuantity}
            </div>
          </div>
        </div>

        <div style={{ fontSize: '0.8rem', color: '#94a3b8', marginBottom: '20px' }}>
          Added on {new Date(equipment.createdAt).toLocaleDateString()}
        </div>

        {equipment.availableQuantity > 0 ? (
          <Link to={`/equipment/${equipment._id}/book`} className="btn btn-primary">
            Request Borrowing
          </Link>
        ) : (
          <p style={{ color: '#ef476f', fontWeight: '500' }}>Currently unavailable</p>
        )}
      </div>
    </div>
  );
}
