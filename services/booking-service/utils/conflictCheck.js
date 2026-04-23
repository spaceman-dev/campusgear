const Booking = require('../models/Booking');

/**
 * Check for overlapping approved bookings for the same equipment
 * in the requested date range.
 *
 * Two date ranges overlap when:
 *   existingStart < requestedEnd AND existingEnd > requestedStart
 *
 * @param {string} equipmentId - The equipment ID to check
 * @param {Date} borrowDate - Requested borrow start date
 * @param {Date} returnDate - Requested return end date
 * @param {string|null} excludeBookingId - Booking ID to exclude (for updates)
 * @returns {Object} { hasConflict: boolean, conflictingBookings: Array }
 */
async function checkConflicts(equipmentId, borrowDate, returnDate, excludeBookingId = null) {
  const query = {
    equipmentId,
    status: 'approved',
    // Date range overlap condition
    borrowDate: { $lt: new Date(returnDate) },
    returnDate: { $gt: new Date(borrowDate) },
  };

  if (excludeBookingId) {
    query._id = { $ne: excludeBookingId };
  }

  const conflictingBookings = await Booking.find(query);
  const totalConflictingQuantity = conflictingBookings.reduce(
    (sum, booking) => sum + booking.quantityRequested,
    0
  );

  return {
    hasConflict: conflictingBookings.length > 0,
    conflictingBookings,
    totalConflictingQuantity,
  };
}

module.exports = { checkConflicts };
