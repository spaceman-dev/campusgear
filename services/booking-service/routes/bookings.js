const express = require('express');
const { body, validationResult } = require('express-validator');
const axios = require('axios');
const Booking = require('../models/Booking');
const { checkConflicts } = require('../utils/conflictCheck');

const router = express.Router();

const EQUIPMENT_SERVICE_URL = process.env.EQUIPMENT_SERVICE_URL || 'http://localhost:8002';

// Validation for booking creation
const bookingValidation = [
  body('equipmentId').notEmpty().withMessage('Equipment ID is required'),
  body('quantityRequested').isInt({ min: 1 }).withMessage('Quantity must be at least 1'),
  body('borrowDate').isISO8601().withMessage('Valid borrow date is required'),
  body('returnDate').isISO8601().withMessage('Valid return date is required'),
  body('purpose').trim().notEmpty().withMessage('Purpose is required'),
];

/**
 * @swagger
 * /api/v1/bookings:
 *   post:
 *     summary: Create a new booking request
 *     tags: [Bookings]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [equipmentId, quantityRequested, borrowDate, returnDate, purpose]
 *             properties:
 *               equipmentId: { type: string }
 *               quantityRequested: { type: integer, minimum: 1 }
 *               borrowDate: { type: string, format: date-time }
 *               returnDate: { type: string, format: date-time }
 *               purpose: { type: string }
 *     responses:
 *       201:
 *         description: Booking created
 *       409:
 *         description: Booking conflict
 */
router.post('/', bookingValidation, async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { equipmentId, quantityRequested, borrowDate, returnDate, purpose } = req.body;

    // Validate dates
    if (new Date(borrowDate) >= new Date(returnDate)) {
      return res.status(400).json({ error: 'Return date must be after borrow date' });
    }

    // Fetch equipment details from equipment service
    let equipment;
    try {
      const response = await axios.get(`${EQUIPMENT_SERVICE_URL}/api/v1/equipment/${equipmentId}`);
      equipment = response.data;
    } catch (err) {
      if (err.response && err.response.status === 404) {
        return res.status(404).json({ error: 'Equipment not found' });
      }
      throw err;
    }

    // Check available quantity
    if (equipment.availableQuantity < quantityRequested) {
      return res.status(409).json({
        error: `Insufficient quantity. Only ${equipment.availableQuantity} available out of ${equipment.totalQuantity} total.`,
      });
    }

    // Check for overlapping approved bookings
    const { hasConflict, totalConflictingQuantity } = await checkConflicts(
      equipmentId,
      borrowDate,
      returnDate
    );

    // Check if approving this would exceed available quantity
    if (totalConflictingQuantity + quantityRequested > equipment.totalQuantity) {
      return res.status(409).json({
        error: `Booking conflict: ${totalConflictingQuantity} units already booked for overlapping dates. Only ${equipment.totalQuantity - totalConflictingQuantity} available.`,
      });
    }

    const booking = await Booking.create({
      equipmentId,
      equipmentName: equipment.name,
      requestedBy: req.headers['x-user-id'],
      requestedByName: req.headers['x-user-name'] || 'Unknown',
      requestedByRole: req.headers['x-user-role'] || 'student',
      quantityRequested,
      borrowDate: new Date(borrowDate),
      returnDate: new Date(returnDate),
      purpose,
      status: 'pending',
    });

    res.status(201).json({ message: 'Booking request created', booking });
  } catch (err) {
    next(err);
  }
});

/**
 * @swagger
 * /api/v1/bookings/my:
 *   get:
 *     summary: Get current user's bookings
 *     tags: [Bookings]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of user's bookings
 */
router.get('/my', async (req, res, next) => {
  try {
    const userId = req.headers['x-user-id'];
    const bookings = await Booking.find({ requestedBy: userId }).sort({ createdAt: -1 });
    res.json(bookings);
  } catch (err) {
    next(err);
  }
});

/**
 * @swagger
 * /api/v1/bookings:
 *   get:
 *     summary: Get all bookings (admin/staff)
 *     tags: [Bookings]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of all bookings
 */
router.get('/', async (req, res, next) => {
  try {
    const userRole = req.headers['x-user-role'];
    if (userRole !== 'admin' && userRole !== 'staff') {
      return res.status(403).json({ error: 'Access denied. Admin or staff only.' });
    }

    const { status } = req.query;
    const filter = {};
    if (status) {
      filter.status = status;
    }

    const bookings = await Booking.find(filter).sort({ createdAt: -1 });
    res.json(bookings);
  } catch (err) {
    next(err);
  }
});

/**
 * @swagger
 * /api/v1/bookings/conflicts:
 *   get:
 *     summary: Check booking conflicts for an equipment+date range
 *     tags: [Bookings]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: equipmentId
 *         required: true
 *         schema: { type: string }
 *       - in: query
 *         name: borrowDate
 *         required: true
 *         schema: { type: string }
 *       - in: query
 *         name: returnDate
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Conflict check result
 */
router.get('/conflicts', async (req, res, next) => {
  try {
    const { equipmentId, borrowDate, returnDate } = req.query;
    if (!equipmentId || !borrowDate || !returnDate) {
      return res.status(400).json({ error: 'equipmentId, borrowDate, and returnDate are required' });
    }

    const result = await checkConflicts(equipmentId, borrowDate, returnDate);
    res.json(result);
  } catch (err) {
    next(err);
  }
});

/**
 * @swagger
 * /api/v1/bookings/{id}/approve:
 *   put:
 *     summary: Approve a booking (admin/staff)
 *     tags: [Bookings]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Booking approved
 */
router.put('/:id/approve', async (req, res, next) => {
  try {
    const userRole = req.headers['x-user-role'];
    if (userRole !== 'admin' && userRole !== 'staff') {
      return res.status(403).json({ error: 'Only admin/staff can approve bookings' });
    }

    const booking = await Booking.findById(req.params.id);
    if (!booking) {
      return res.status(404).json({ error: 'Booking not found' });
    }

    if (booking.status !== 'pending') {
      return res.status(400).json({ error: `Cannot approve a booking with status: ${booking.status}` });
    }

    // Check for conflicts before approving
    const { totalConflictingQuantity } = await checkConflicts(
      booking.equipmentId,
      booking.borrowDate,
      booking.returnDate,
      booking._id.toString()
    );

    // Fetch equipment to verify available quantity
    let equipment;
    try {
      const response = await axios.get(
        `${EQUIPMENT_SERVICE_URL}/api/v1/equipment/${booking.equipmentId}`
      );
      equipment = response.data;
    } catch (err) {
      return res.status(500).json({ error: 'Could not verify equipment availability' });
    }

    if (totalConflictingQuantity + booking.quantityRequested > equipment.totalQuantity) {
      return res.status(409).json({
        error: 'Cannot approve: would exceed available quantity for the date range',
      });
    }

    // Decrement available quantity on equipment service
    try {
      await axios.patch(
        `${EQUIPMENT_SERVICE_URL}/api/v1/equipment/${booking.equipmentId}/quantity`,
        { adjustment: -booking.quantityRequested }
      );
    } catch (err) {
      return res.status(500).json({ error: 'Failed to update equipment availability' });
    }

    booking.status = 'approved';
    booking.approvedBy = req.headers['x-user-id'];
    booking.adminNotes = req.body.adminNotes || '';
    await booking.save();

    res.json({ message: 'Booking approved', booking });
  } catch (err) {
    next(err);
  }
});

/**
 * @swagger
 * /api/v1/bookings/{id}/reject:
 *   put:
 *     summary: Reject a booking (admin/staff)
 *     tags: [Bookings]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Booking rejected
 */
router.put('/:id/reject', async (req, res, next) => {
  try {
    const userRole = req.headers['x-user-role'];
    if (userRole !== 'admin' && userRole !== 'staff') {
      return res.status(403).json({ error: 'Only admin/staff can reject bookings' });
    }

    const booking = await Booking.findById(req.params.id);
    if (!booking) {
      return res.status(404).json({ error: 'Booking not found' });
    }

    if (booking.status !== 'pending') {
      return res.status(400).json({ error: `Cannot reject a booking with status: ${booking.status}` });
    }

    booking.status = 'rejected';
    booking.approvedBy = req.headers['x-user-id'];
    booking.adminNotes = req.body.adminNotes || '';
    await booking.save();

    res.json({ message: 'Booking rejected', booking });
  } catch (err) {
    next(err);
  }
});

/**
 * @swagger
 * /api/v1/bookings/{id}/return:
 *   put:
 *     summary: Mark booking as returned (admin/staff)
 *     tags: [Bookings]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Booking marked as returned
 */
router.put('/:id/return', async (req, res, next) => {
  try {
    const userRole = req.headers['x-user-role'];
    if (userRole !== 'admin' && userRole !== 'staff') {
      return res.status(403).json({ error: 'Only admin/staff can mark returns' });
    }

    const booking = await Booking.findById(req.params.id);
    if (!booking) {
      return res.status(404).json({ error: 'Booking not found' });
    }

    if (booking.status !== 'approved') {
      return res.status(400).json({ error: 'Only approved bookings can be marked as returned' });
    }

    // Increment available quantity back on equipment service
    try {
      await axios.patch(
        `${EQUIPMENT_SERVICE_URL}/api/v1/equipment/${booking.equipmentId}/quantity`,
        { adjustment: booking.quantityRequested }
      );
    } catch (err) {
      return res.status(500).json({ error: 'Failed to update equipment availability' });
    }

    booking.status = 'returned';
    booking.adminNotes = req.body.adminNotes || booking.adminNotes;
    await booking.save();

    res.json({ message: 'Booking marked as returned', booking });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
