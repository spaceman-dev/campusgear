const mongoose = require('mongoose');

const bookingSchema = new mongoose.Schema(
  {
    equipmentId: {
      type: String,
      required: [true, 'Equipment ID is required'],
    },
    equipmentName: {
      type: String,
      required: true,
    },
    requestedBy: {
      type: String,
      required: [true, 'User ID is required'],
    },
    requestedByName: {
      type: String,
      required: true,
    },
    requestedByRole: {
      type: String,
      default: 'student',
    },
    quantityRequested: {
      type: Number,
      required: true,
      min: 1,
    },
    borrowDate: {
      type: Date,
      required: [true, 'Borrow date is required'],
    },
    returnDate: {
      type: Date,
      required: [true, 'Return date is required'],
    },
    purpose: {
      type: String,
      required: [true, 'Purpose is required'],
      trim: true,
      maxlength: 500,
    },
    status: {
      type: String,
      enum: ['pending', 'approved', 'rejected', 'returned', 'overdue'],
      default: 'pending',
    },
    approvedBy: {
      type: String,
      default: null,
    },
    adminNotes: {
      type: String,
      default: '',
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Booking', bookingSchema);
