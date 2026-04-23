import React, { useState, useEffect, useCallback } from 'react';
import api from '../services/api';
import LoadingSpinner from '../components/LoadingSpinner';

export default function AdminPanel() {
  const [activeTab, setActiveTab] = useState('pending');
  const [bookings, setBookings] = useState([]);
  const [equipment, setEquipment] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [noteInputs, setNoteInputs] = useState({});

  // Equipment form state
  const [showEquipForm, setShowEquipForm] = useState(false);
  const [editingEquip, setEditingEquip] = useState(null);
  const [equipForm, setEquipForm] = useState({
    name: '', category: 'laptop', description: '', condition: 'good', totalQuantity: 1,
  });

  const fetchBookings = useCallback(async () => {
    try {
      const res = await api.get('/bookings');
      setBookings(res.data);
    } catch (err) {
      console.error('Error fetching bookings:', err);
    }
  }, []);

  const fetchEquipment = useCallback(async () => {
    try {
      const res = await api.get('/equipment');
      setEquipment(res.data);
    } catch (err) {
      console.error('Error fetching equipment:', err);
    }
  }, []);

  useEffect(() => {
    async function loadData() {
      setLoading(true);
      await Promise.all([fetchBookings(), fetchEquipment()]);
      setLoading(false);
    }
    loadData();
  }, [fetchBookings, fetchEquipment]);

  const handleBookingAction = async (bookingId, action) => {
    setError('');
    setSuccess('');
    setActionLoading(bookingId);
    try {
      await api.put(`/bookings/${bookingId}/${action}`, {
        adminNotes: noteInputs[bookingId] || '',
      });
      setSuccess(`Booking ${action}${action === 'return' ? 'ed' : action === 'approve' ? 'd' : 'ed'} successfully`);
      await fetchBookings();
      await fetchEquipment();
    } catch (err) {
      setError(err.response?.data?.error || `Failed to ${action} booking`);
    } finally {
      setActionLoading('');
    }
  };

  const handleEquipSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    try {
      if (editingEquip) {
        await api.put(`/equipment/${editingEquip._id}`, equipForm);
        setSuccess('Equipment updated successfully');
      } else {
        await api.post('/equipment', equipForm);
        setSuccess('Equipment added successfully');
      }
      await fetchEquipment();
      resetEquipForm();
    } catch (err) {
      setError(err.response?.data?.error || err.response?.data?.errors?.[0]?.msg || 'Failed to save equipment');
    }
  };

  const handleDeleteEquip = async (equipId) => {
    if (!window.confirm('Are you sure you want to delete this equipment?')) return;
    setError('');
    try {
      await api.delete(`/equipment/${equipId}`);
      setSuccess('Equipment deleted successfully');
      await fetchEquipment();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to delete equipment');
    }
  };

  const startEditEquip = (item) => {
    setEditingEquip(item);
    setEquipForm({
      name: item.name,
      category: item.category,
      description: item.description || '',
      condition: item.condition,
      totalQuantity: item.totalQuantity,
    });
    setShowEquipForm(true);
  };

  const resetEquipForm = () => {
    setShowEquipForm(false);
    setEditingEquip(null);
    setEquipForm({ name: '', category: 'laptop', description: '', condition: 'good', totalQuantity: 1 });
  };

  const filteredBookings = activeTab === 'pending'
    ? bookings.filter((b) => b.status === 'pending')
    : bookings;

  if (loading) return <LoadingSpinner />;

  return (
    <div className="container">
      <div className="page-header">
        <h1>Admin Panel</h1>
        <p>Manage bookings and equipment</p>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      <div className="tabs">
        <button className={`tab-btn ${activeTab === 'pending' ? 'active' : ''}`} onClick={() => setActiveTab('pending')}>
          Pending Approvals ({bookings.filter((b) => b.status === 'pending').length})
        </button>
        <button className={`tab-btn ${activeTab === 'all' ? 'active' : ''}`} onClick={() => setActiveTab('all')}>
          All Bookings
        </button>
        <button className={`tab-btn ${activeTab === 'equipment' ? 'active' : ''}`} onClick={() => setActiveTab('equipment')}>
          Manage Equipment
        </button>
      </div>

      {/* ── Bookings Tab ── */}
      {(activeTab === 'pending' || activeTab === 'all') && (
        <div className="card" style={{ overflowX: 'auto' }}>
          {filteredBookings.length === 0 ? (
            <p style={{ color: '#64748b', textAlign: 'center', padding: '20px' }}>
              {activeTab === 'pending' ? 'No pending bookings.' : 'No bookings found.'}
            </p>
          ) : (
            <table className="bookings-table">
              <thead>
                <tr>
                  <th>Equipment</th>
                  <th>Requested By</th>
                  <th>Qty</th>
                  <th>Dates</th>
                  <th>Purpose</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredBookings.map((b) => (
                  <tr key={b._id}>
                    <td><strong>{b.equipmentName}</strong></td>
                    <td>{b.requestedByName}<br /><span style={{ fontSize: '0.75rem', color: '#94a3b8' }}>{b.requestedByRole}</span></td>
                    <td>{b.quantityRequested}</td>
                    <td style={{ whiteSpace: 'nowrap' }}>
                      {new Date(b.borrowDate).toLocaleDateString()} –<br />
                      {new Date(b.returnDate).toLocaleDateString()}
                    </td>
                    <td style={{ maxWidth: '150px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{b.purpose}</td>
                    <td><span className={`status-badge status-${b.status}`}>{b.status}</span></td>
                    <td>
                      {b.status === 'pending' && (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', minWidth: '180px' }}>
                          <input
                            type="text"
                            placeholder="Admin note (optional)"
                            value={noteInputs[b._id] || ''}
                            onChange={(e) => setNoteInputs((p) => ({ ...p, [b._id]: e.target.value }))}
                            style={{ padding: '4px 8px', fontSize: '0.8rem', borderRadius: '4px', border: '1px solid #cbd5e1' }}
                          />
                          <div style={{ display: 'flex', gap: '4px' }}>
                            <button
                              className="btn btn-success btn-sm"
                              onClick={() => handleBookingAction(b._id, 'approve')}
                              disabled={actionLoading === b._id}
                            >
                              Approve
                            </button>
                            <button
                              className="btn btn-danger btn-sm"
                              onClick={() => handleBookingAction(b._id, 'reject')}
                              disabled={actionLoading === b._id}
                            >
                              Reject
                            </button>
                          </div>
                        </div>
                      )}
                      {b.status === 'approved' && (
                        <button
                          className="btn btn-secondary btn-sm"
                          onClick={() => handleBookingAction(b._id, 'return')}
                          disabled={actionLoading === b._id}
                        >
                          Mark Returned
                        </button>
                      )}
                      {(b.status === 'rejected' || b.status === 'returned') && (
                        <span style={{ fontSize: '0.8rem', color: '#94a3b8' }}>{b.adminNotes || '—'}</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* ── Equipment Tab ── */}
      {activeTab === 'equipment' && (
        <>
          <div style={{ marginBottom: '16px' }}>
            <button className="btn btn-primary" onClick={() => { resetEquipForm(); setShowEquipForm(true); }}>
              + Add Equipment
            </button>
          </div>

          {/* Equipment Form Modal */}
          {showEquipForm && (
            <div className="modal-overlay" onClick={resetEquipForm}>
              <div className="modal" onClick={(e) => e.stopPropagation()}>
                <h2>{editingEquip ? 'Edit Equipment' : 'Add Equipment'}</h2>
                <form onSubmit={handleEquipSubmit}>
                  <div className="form-group">
                    <label>Name</label>
                    <input type="text" value={equipForm.name} onChange={(e) => setEquipForm((p) => ({ ...p, name: e.target.value }))} required />
                  </div>
                  <div className="form-group">
                    <label>Category</label>
                    <select value={equipForm.category} onChange={(e) => setEquipForm((p) => ({ ...p, category: e.target.value }))}>
                      {['laptop', 'projector', 'lab-kit', 'sports', 'camera', 'arduino', 'other'].map((c) => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label>Description</label>
                    <textarea rows={2} value={equipForm.description} onChange={(e) => setEquipForm((p) => ({ ...p, description: e.target.value }))} />
                  </div>
                  <div className="form-group">
                    <label>Condition</label>
                    <select value={equipForm.condition} onChange={(e) => setEquipForm((p) => ({ ...p, condition: e.target.value }))}>
                      {['excellent', 'good', 'fair', 'under-repair'].map((c) => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label>Total Quantity</label>
                    <input type="number" min="1" value={equipForm.totalQuantity} onChange={(e) => setEquipForm((p) => ({ ...p, totalQuantity: parseInt(e.target.value, 10) || 1 }))} required />
                  </div>
                  <div className="modal-actions">
                    <button type="button" className="btn btn-secondary" onClick={resetEquipForm}>Cancel</button>
                    <button type="submit" className="btn btn-primary">{editingEquip ? 'Update' : 'Add'}</button>
                  </div>
                </form>
              </div>
            </div>
          )}

          <div className="card" style={{ overflowX: 'auto' }}>
            <table className="bookings-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Category</th>
                  <th>Condition</th>
                  <th>Total</th>
                  <th>Available</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {equipment.map((item) => (
                  <tr key={item._id}>
                    <td><strong>{item.name}</strong></td>
                    <td><span className="category-badge">{item.category}</span></td>
                    <td><span className={`condition-badge condition-${item.condition}`}>{item.condition}</span></td>
                    <td>{item.totalQuantity}</td>
                    <td>{item.availableQuantity}</td>
                    <td>
                      <div style={{ display: 'flex', gap: '4px' }}>
                        <button className="btn btn-secondary btn-sm" onClick={() => startEditEquip(item)}>Edit</button>
                        <button className="btn btn-danger btn-sm" onClick={() => handleDeleteEquip(item._id)}>Delete</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
