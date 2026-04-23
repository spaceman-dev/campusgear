const mongoose = require('mongoose');

const equipmentSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Equipment name is required'],
      trim: true,
      maxlength: 200,
    },
    category: {
      type: String,
      required: [true, 'Category is required'],
      enum: ['laptop', 'projector', 'lab-kit', 'sports', 'camera', 'arduino', 'other'],
    },
    description: {
      type: String,
      trim: true,
      maxlength: 500,
      default: '',
    },
    condition: {
      type: String,
      enum: ['excellent', 'good', 'fair', 'under-repair'],
      default: 'good',
    },
    totalQuantity: {
      type: Number,
      required: [true, 'Total quantity is required'],
      min: 1,
    },
    availableQuantity: {
      type: Number,
      required: true,
      min: 0,
    },
    imageUrl: {
      type: String,
      default: '',
    },
    addedBy: {
      type: String, // User ID from auth service
      required: true,
    },
  },
  { timestamps: true }
);

// Text index for search
equipmentSchema.index({ name: 'text', description: 'text' });

module.exports = mongoose.model('Equipment', equipmentSchema);
