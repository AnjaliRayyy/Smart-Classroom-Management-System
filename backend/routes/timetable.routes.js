const express = require('express');
const { body } = require('express-validator');
const {
  createSlot,
  getSlots,
  updateSlot,
  deleteSlot,
} = require('../controllers/timetable.controller');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const TIME_REGEX = /^\d{2}:\d{2}$/;

router.use(authenticate);

// POST /api/timetable (admin)
router.post(
  '/',
  authorize('admin'),
  [
    body('courseId').isMongoId().withMessage('Valid courseId is required'),
    body('teacherId').isMongoId().withMessage('Valid teacherId is required'),
    body('classroomId').isMongoId().withMessage('Valid classroomId is required'),
    body('day').isIn(DAYS).withMessage('Day must be Monday through Sunday'),
    body('startTime').matches(TIME_REGEX).withMessage('startTime must be in HH:MM format'),
    body('endTime').matches(TIME_REGEX).withMessage('endTime must be in HH:MM format'),
  ],
  createSlot
);

// GET /api/timetable
router.get('/', getSlots);

// PUT /api/timetable/:id (admin)
router.put(
  '/:id',
  authorize('admin'),
  [
    body('teacherId').optional().isMongoId().withMessage('Valid teacherId is required'),
    body('classroomId').optional().isMongoId().withMessage('Valid classroomId is required'),
    body('day').optional().isIn(DAYS).withMessage('Day must be Monday through Sunday'),
    body('startTime').optional().matches(TIME_REGEX).withMessage('startTime must be in HH:MM format'),
    body('endTime').optional().matches(TIME_REGEX).withMessage('endTime must be in HH:MM format'),
  ],
  updateSlot
);

// DELETE /api/timetable/:id (admin)
router.delete('/:id', authorize('admin'), deleteSlot);

module.exports = router;
