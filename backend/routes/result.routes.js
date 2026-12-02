const express = require('express');
const { body } = require('express-validator');
const {
  createResult,
  publishResult,
  getCourseResults,
  getMyResults,
  updateResult,
} = require('../controllers/result.controller');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();

router.use(authenticate);

// POST /api/results (teacher)
router.post(
  '/',
  authorize('teacher'),
  [
    body('courseId').isMongoId().withMessage('Valid courseId is required'),
    body('examName').trim().notEmpty().withMessage('Exam name is required'),
    body('maxMarks').isFloat({ min: 1 }).withMessage('maxMarks must be at least 1'),
    body('entries').isArray({ min: 1 }).withMessage('Entries array is required'),
    body('entries.*.student').isMongoId().withMessage('Valid student ID is required in entries'),
    body('entries.*.marks').isFloat({ min: 0 }).withMessage('Marks must be a non-negative number'),
  ],
  createResult
);

// GET /api/results/my (student)
router.get('/my', authorize('student'), getMyResults);

// GET /api/results/course/:courseId (teacher, admin)
router.get('/course/:courseId', authorize('teacher', 'admin'), getCourseResults);

// PATCH /api/results/:id/publish (teacher)
router.patch('/:id/publish', authorize('teacher'), publishResult);

// PUT /api/results/:id (teacher)
router.put(
  '/:id',
  authorize('teacher'),
  [
    body('examName').optional().trim().notEmpty().withMessage('Exam name cannot be empty'),
    body('maxMarks').optional().isFloat({ min: 1 }).withMessage('maxMarks must be at least 1'),
    body('entries').optional().isArray({ min: 1 }).withMessage('Entries array must not be empty'),
    body('entries.*.student').optional().isMongoId().withMessage('Valid student ID is required in entries'),
    body('entries.*.marks').optional().isFloat({ min: 0 }).withMessage('Marks must be a non-negative number'),
  ],
  updateResult
);

module.exports = router;
