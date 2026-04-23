import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import api from '../services/api';
import LoadingSpinner from '../components/LoadingSpinner';

export default function BookingForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [equipment, setEquipment] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const { register, handleSubmit, watch, formState: { errors } } = useForm();
  const watchBorrowDate = watch('borrowDate');
  const watchReturnDate = watch('returnDate');

  useEffect(() => {
    async function fetchEquipment() {
      try {
        const res = await api.get(`/equipment/${id}`);
        setEquipment(res.data);
      } catch (err) {
        setError('Failed to load equipment details');
      } finally {
        setLoading(false);
      }
    }
    fetchEquipment();
  }, [id]);

  const onSubmit = async (data) => {
    setError('');
    setSuccess('');
    setSubmitting(true);
    try {
      await api.post('/bookings', {
        equipmentId: id,
        quantityRequested: parseInt(data.quantityRequested, 10),
        borrowDate: new Date(data.borrowDate).toISOString(),
        returnDate: new Date(data.returnDate).toISOString(),
        purpose: data.purpose,
      });
      setSuccess('Booking request submitted successfully! Waiting for approval.');
      setTimeout(() => navigate('/my-bookings'), 2000);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to create booking. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <LoadingSpinner />;
  if (!equipment) return <div className="container"><div className="alert alert-error">Equipment not found</div></div>;

  // Minimum date: today
  const today = new Date().toISOString().split('T')[0];

  return (
    <div className="container">
      <div className="page-header">
        <Link to={`/equipment/${id}`} style={{ fontSize: '0.9rem', color: '#64748b' }}>← Back to {equipment.name}</Link>
        <h1 style={{ marginTop: '8px' }}>Request Borrowing</h1>
        <p>Requesting: <strong>{equipment.name}</strong> ({equipment.availableQuantity} available)</p>
      </div>

      <div className="card" style={{ maxWidth: '500px' }}>
        {error && <div className="alert alert-error">{error}</div>}
        {success && <div className="alert alert-success">{success}</div>}

        <form onSubmit={handleSubmit(onSubmit)}>
          <div className="form-group">
            <label>Borrow Date</label>
            <input
              type="date"
              min={today}
              {...register('borrowDate', { required: 'Borrow date is required' })}
            />
            {errors.borrowDate && <div className="form-error">{errors.borrowDate.message}</div>}
          </div>

          <div className="form-group">
            <label>Return Date</label>
            <input
              type="date"
              min={watchBorrowDate || today}
              {...register('returnDate', {
                required: 'Return date is required',
                validate: (value) =>
                  !watchBorrowDate || value > watchBorrowDate || 'Return date must be after borrow date',
              })}
            />
            {errors.returnDate && <div className="form-error">{errors.returnDate.message}</div>}
          </div>

          <div className="form-group">
            <label>Quantity (max: {equipment.availableQuantity})</label>
            <input
              type="number"
              min="1"
              max={equipment.availableQuantity}
              {...register('quantityRequested', {
                required: 'Quantity is required',
                min: { value: 1, message: 'Minimum 1' },
                max: { value: equipment.availableQuantity, message: `Max ${equipment.availableQuantity}` },
              })}
            />
            {errors.quantityRequested && <div className="form-error">{errors.quantityRequested.message}</div>}
          </div>

          <div className="form-group">
            <label>Purpose</label>
            <textarea
              rows={3}
              placeholder="Describe why you need this equipment..."
              {...register('purpose', { required: 'Purpose is required' })}
            />
            {errors.purpose && <div className="form-error">{errors.purpose.message}</div>}
          </div>

          <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={submitting}>
            {submitting ? 'Submitting...' : 'Submit Request'}
          </button>
        </form>
      </div>
    </div>
  );
}
