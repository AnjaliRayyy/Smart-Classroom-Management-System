const express = require('express');
const { body } = require('express-validator');
const {
  createBooking,
  getBookings,
  deleteBooking,
  getFreeRooms,
} = require('../controllers/booking.controller');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();

const TIME_REGEX = /^\d{2}:\d{2}$/;

router.use(authenticate);

// GET /api/bookings/free-rooms (teacher)
router.get('/free-rooms', authorize('teacher'), getFreeRooms);

// POST /api/bookings (teacher)
router.post(
  '/',
  authorize('teacher'),
  [
    body('courseId').isMongoId().withMessage('Valid courseId is required'),
    body('classroomId').isMongoId().withMessage('Valid classroomId is required'),
    body('date').isISO8601().withMessage('Valid date (YYYY-MM-DD) is required'),
    body('startTime').matches(TIME_REGEX).withMessage('startTime must be in HH:MM format'),
    body('endTime').matches(TIME_REGEX).withMessage('endTime must be in HH:MM format'),
  ],
  createBooking
);

// GET /api/bookings
router.get('/', getBookings);

// DELETE /api/bookings/:id (teacher, admin)
router.delete('/:id', authorize('teacher', 'admin'), deleteBooking);

module.exports = router;
