const express = require('express');
const { body, param, query, validationResult } = require('express-validator');
const Equipment = require('../models/Equipment');

const router = express.Router();

// Validation middleware for equipment creation/update
const equipmentValidation = [
  body('name').trim().notEmpty().withMessage('Equipment name is required'),
  body('category')
    .isIn(['laptop', 'projector', 'lab-kit', 'sports', 'camera', 'arduino', 'other'])
    .withMessage('Invalid category'),
  body('description').optional().trim(),
  body('condition')
    .optional()
    .isIn(['excellent', 'good', 'fair', 'under-repair'])
    .withMessage('Invalid condition'),
  body('totalQuantity')
    .isInt({ min: 1 })
    .withMessage('Total quantity must be at least 1'),
];

/**
 * @swagger
 * /api/v1/equipment:
 *   get:
 *     summary: List all equipment with optional filters
 *     tags: [Equipment]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: category
 *         schema: { type: string }
 *       - in: query
 *         name: available
 *         schema: { type: string }
 *       - in: query
 *         name: search
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: List of equipment
 */
router.get('/', async (req, res, next) => {
  try {
    const { category, available, search } = req.query;
    const filter = {};

    if (category) {
      filter.category = category;
    }

    if (available === 'true') {
      filter.availableQuantity = { $gt: 0 };
    }

    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
      ];
    }

    const equipment = await Equipment.find(filter).sort({ createdAt: -1 });
    res.json(equipment);
  } catch (err) {
    next(err);
  }
});

/**
 * @swagger
 * /api/v1/equipment/{id}:
 *   get:
 *     summary: Get single equipment item
 *     tags: [Equipment]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Equipment details
 *       404:
 *         description: Equipment not found
 */
router.get('/:id', async (req, res, next) => {
  try {
    const equipment = await Equipment.findById(req.params.id);
    if (!equipment) {
      return res.status(404).json({ error: 'Equipment not found' });
    }
    res.json(equipment);
  } catch (err) {
    next(err);
  }
});

/**
 * @swagger
 * /api/v1/equipment:
 *   post:
 *     summary: Add new equipment (admin only)
 *     tags: [Equipment]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name, category, totalQuantity]
 *             properties:
 *               name: { type: string }
 *               category: { type: string }
 *               description: { type: string }
 *               condition: { type: string }
 *               totalQuantity: { type: integer }
 *     responses:
 *       201:
 *         description: Equipment created
 *       403:
 *         description: Admin only
 */
router.post('/', equipmentValidation, async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    // Check admin role from gateway-forwarded header
    const userRole = req.headers['x-user-role'];
    if (userRole !== 'admin') {
      return res.status(403).json({ error: 'Only admins can add equipment' });
    }

    const { name, category, description, condition, totalQuantity, imageUrl } = req.body;

    const equipment = await Equipment.create({
      name,
      category,
      description: description || '',
      condition: condition || 'good',
      totalQuantity,
      availableQuantity: totalQuantity,
      imageUrl: imageUrl || '',
      addedBy: req.headers['x-user-id'],
    });

    res.status(201).json({ message: 'Equipment added successfully', equipment });
  } catch (err) {
    next(err);
  }
});

/**
 * @swagger
 * /api/v1/equipment/{id}:
 *   put:
 *     summary: Update equipment (admin only)
 *     tags: [Equipment]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Equipment updated
 */
router.put('/:id', async (req, res, next) => {
  try {
    const userRole = req.headers['x-user-role'];
    if (userRole !== 'admin') {
      return res.status(403).json({ error: 'Only admins can update equipment' });
    }

    const equipment = await Equipment.findById(req.params.id);
    if (!equipment) {
      return res.status(404).json({ error: 'Equipment not found' });
    }

    const { name, category, description, condition, totalQuantity, imageUrl } = req.body;

    // Adjust available quantity based on total quantity change
    if (totalQuantity !== undefined) {
      const diff = totalQuantity - equipment.totalQuantity;
      equipment.availableQuantity = Math.max(0, equipment.availableQuantity + diff);
      equipment.totalQuantity = totalQuantity;
    }

    if (name) equipment.name = name;
    if (category) equipment.category = category;
    if (description !== undefined) equipment.description = description;
    if (condition) equipment.condition = condition;
    if (imageUrl !== undefined) equipment.imageUrl = imageUrl;

    await equipment.save();

    res.json({ message: 'Equipment updated successfully', equipment });
  } catch (err) {
    next(err);
  }
});

/**
 * @swagger
 * /api/v1/equipment/{id}:
 *   delete:
 *     summary: Delete equipment (admin only)
 *     tags: [Equipment]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Equipment deleted
 */
router.delete('/:id', async (req, res, next) => {
  try {
    const userRole = req.headers['x-user-role'];
    if (userRole !== 'admin') {
      return res.status(403).json({ error: 'Only admins can delete equipment' });
    }

    const equipment = await Equipment.findByIdAndDelete(req.params.id);
    if (!equipment) {
      return res.status(404).json({ error: 'Equipment not found' });
    }

    res.json({ message: 'Equipment deleted successfully' });
  } catch (err) {
    next(err);
  }
});

// Internal endpoint: update available quantity (called by booking service via gateway)
router.patch('/:id/quantity', async (req, res, next) => {
  try {
    const { adjustment } = req.body; // positive to increase, negative to decrease
    const equipment = await Equipment.findById(req.params.id);
    if (!equipment) {
      return res.status(404).json({ error: 'Equipment not found' });
    }

    equipment.availableQuantity = Math.max(0, equipment.availableQuantity + adjustment);
    await equipment.save();

    res.json({ availableQuantity: equipment.availableQuantity });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
