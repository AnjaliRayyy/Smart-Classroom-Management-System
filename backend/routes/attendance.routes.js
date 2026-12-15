const express = require('express');
const { body } = require('express-validator');
const {
  markAttendance,
  getCourseAttendance,
  getMyAttendance,
  updateAttendance,
} = require('../controllers/attendance.controller');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();

router.use(authenticate);

// POST /api/attendance (teacher)
router.post(
  '/',
  authorize('teacher'),
  [
    body('timetableSlotId').optional({ values: 'falsy' }).isMongoId().withMessage('Valid timetableSlotId is required'),
    body('bookingId').optional({ values: 'falsy' }).isMongoId().withMessage('Valid bookingId is required'),
    body('sessionDate').isISO8601().withMessage('Valid sessionDate (YYYY-MM-DD) is required'),
    body('records').isArray({ min: 1 }).withMessage('Attendance records array is required'),
    body('records.*.student').isMongoId().withMessage('Valid student ID is required in records'),
    body('records.*.status')
      .isIn(['Present', 'Absent'])
      .withMessage('Status must be Present or Absent'),
  ],
  markAttendance
);

// GET /api/attendance/my (student)
router.get('/my', authorize('student'), getMyAttendance);

// GET /api/attendance/course/:courseId (teacher, admin)
router.get('/course/:courseId', authorize('teacher', 'admin'), getCourseAttendance);

// PUT /api/attendance/:id (teacher)
router.put(
  '/:id',
  authorize('teacher'),
  [
    body('records').isArray({ min: 1 }).withMessage('Attendance records array is required'),
    body('records.*.student').isMongoId().withMessage('Valid student ID is required in records'),
    body('records.*.status')
      .isIn(['Present', 'Absent'])
      .withMessage('Status must be Present or Absent'),
  ],
  updateAttendance
);

module.exports = router;
