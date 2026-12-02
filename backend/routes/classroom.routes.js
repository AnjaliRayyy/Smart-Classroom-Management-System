const express = require('express');
const { body } = require('express-validator');
const {
  createClassroom,
  getClassrooms,
  getClassroom,
  updateClassroom,
  deleteClassroom,
} = require('../controllers/classroom.controller');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();

router.use(authenticate);

// POST /api/classrooms (admin)
router.post(
  '/',
  authorize('admin'),
  [
    body('roomNumber').trim().notEmpty().withMessage('Room number is required'),
    body('capacity').isInt({ min: 1 }).withMessage('Capacity must be at least 1'),
  ],
  createClassroom
);

// GET /api/classrooms
router.get('/', getClassrooms);

// GET /api/classrooms/:id
router.get('/:id', getClassroom);

// PUT /api/classrooms/:id (admin)
router.put(
  '/:id',
  authorize('admin'),
  [
    body('roomNumber').optional().trim().notEmpty().withMessage('Room number cannot be empty'),
    body('capacity').optional().isInt({ min: 1 }).withMessage('Capacity must be at least 1'),
  ],
  updateClassroom
);

// DELETE /api/classrooms/:id (admin)
router.delete('/:id', authorize('admin'), deleteClassroom);

module.exports = router;
