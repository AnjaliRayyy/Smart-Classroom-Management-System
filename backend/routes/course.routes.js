const express = require('express');
const { body } = require('express-validator');
const {
  createCourse,
  getCourses,
  getCourse,
  updateCourse,
  deleteCourse,
} = require('../controllers/course.controller');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();

router.use(authenticate);

// POST /api/courses (admin)
router.post(
  '/',
  authorize('admin'),
  [
    body('code').trim().notEmpty().withMessage('Course code is required'),
    body('name').trim().notEmpty().withMessage('Course name is required'),
    body('teacherId').isMongoId().withMessage('Valid teacherId is required'),
  ],
  createCourse
);

// GET /api/courses
router.get('/', getCourses);

// GET /api/courses/:id
router.get('/:id', getCourse);

// PUT /api/courses/:id (admin)
router.put(
  '/:id',
  authorize('admin'),
  [
    body('name').optional().trim().notEmpty().withMessage('Course name cannot be empty'),
    body('teacherId').optional().isMongoId().withMessage('Valid teacherId is required'),
  ],
  updateCourse
);

// DELETE /api/courses/:id (admin)
router.delete('/:id', authorize('admin'), deleteCourse);

module.exports = router;
