const express = require('express');
const { body } = require('express-validator');
const {
  listUsers,
  approveUser,
  enrollStudent,
  unenrollStudent,
  deleteUser,
} = require('../controllers/user.controller');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();

// All user management routes are admin-only
router.use(authenticate, authorize('admin'));

// GET /api/users
router.get('/', listUsers);

// PATCH /api/users/:id/approve
router.patch('/:id/approve', approveUser);

// POST /api/users/enroll
router.post(
  '/enroll',
  [
    body('studentId').isMongoId().withMessage('Valid studentId is required'),
    body('courseId').isMongoId().withMessage('Valid courseId is required'),
  ],
  enrollStudent
);

// DELETE /api/users/enroll
router.delete(
  '/enroll',
  [
    body('studentId').isMongoId().withMessage('Valid studentId is required'),
    body('courseId').isMongoId().withMessage('Valid courseId is required'),
  ],
  unenrollStudent
);

// DELETE /api/users/:id
router.delete('/:id', deleteUser);

module.exports = router;
