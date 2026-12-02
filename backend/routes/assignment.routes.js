const express = require('express');
const { body } = require('express-validator');
const {
  createAssignment,
  getCourseAssignments,
  submitAssignment,
  gradeSubmission,
  downloadSubmission,
  deleteAssignment,
} = require('../controllers/assignment.controller');
const { authenticate, authorize } = require('../middleware/auth');
const upload = require('../middleware/upload');

const router = express.Router();

router.use(authenticate);

// POST /api/assignments (teacher)
router.post(
  '/',
  authorize('teacher'),
  [
    body('courseId').isMongoId().withMessage('Valid courseId is required'),
    body('title').trim().notEmpty().withMessage('Title is required'),
    body('dueDate').isISO8601().withMessage('Valid dueDate is required'),
    body('maxMarks').isFloat({ min: 1 }).withMessage('maxMarks must be at least 1'),
  ],
  createAssignment
);

// GET /api/assignments/course/:courseId
router.get('/course/:courseId', getCourseAssignments);

// POST /api/assignments/:id/submit (student)
router.post(
  '/:id/submit',
  authorize('student'),
  upload.single('file'),
  submitAssignment
);

// PATCH /api/assignments/:id/grade/:studentId (teacher)
router.patch(
  '/:id/grade/:studentId',
  authorize('teacher'),
  [
    body('marks').isFloat({ min: 0 }).withMessage('Marks must be a non-negative number'),
    body('feedback').optional().isString().withMessage('Feedback must be a string'),
  ],
  gradeSubmission
);

// GET /api/assignments/:id/submissions/:subId/download
router.get('/:id/submissions/:subId/download', downloadSubmission);

// DELETE /api/assignments/:id (teacher, admin)
router.delete('/:id', authorize('teacher', 'admin'), deleteAssignment);

module.exports = router;
