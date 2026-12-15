const express = require('express');
const { body } = require('express-validator');
const {
  listUsers,
  createUser,
  approveUser,
  updateUser,
  resetUserPassword,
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

// POST /api/users  (admin creates a new user)
router.post(
  '/',
  [
    body('name').trim().notEmpty().withMessage('Name is required'),
    body('role').isIn(['admin', 'teacher', 'student']).withMessage('Role must be admin, teacher, or student'),
    body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
    body('email').optional({ values: 'falsy' }).isEmail().withMessage('Valid email is required').normalizeEmail(),
    body('rollNumber').optional({ values: 'falsy' }).trim().isLength({ min: 2 }).withMessage('Roll number must be at least 2 characters'),
    body('phone').optional({ values: 'falsy' }).trim().isLength({ min: 7, max: 20 }).withMessage('Enter a valid contact number'),
    body('registrationYear').optional({ values: 'falsy' }).isInt({ min: 1990, max: 2100 }).withMessage('Enter a valid registration year'),
  ],
  createUser
);

// PATCH /api/users/:id/approve  (approve or revoke approval for teacher/student)
router.patch('/:id/approve', approveUser);

// PUT /api/users/:id  (edit user details)
router.put(
  '/:id',
  [
    body('name').optional().trim().notEmpty().withMessage('Name cannot be empty'),
    body('email').optional({ values: 'falsy' }).isEmail().withMessage('Valid email is required').normalizeEmail(),
    body('rollNumber').optional({ values: 'falsy' }).trim().isLength({ min: 2 }).withMessage('Roll number must be at least 2 characters'),
    body('phone').optional({ values: 'falsy' }).trim().isLength({ min: 7, max: 20 }).withMessage('Enter a valid contact number'),
    body('registrationYear').optional({ values: 'falsy' }).isInt({ min: 1990, max: 2100 }).withMessage('Enter a valid registration year'),
    body('role').optional().isIn(['admin', 'teacher', 'student']).withMessage('Invalid role'),
  ],
  updateUser
);

// PATCH /api/users/:id/reset-password
router.patch(
  '/:id/reset-password',
  [body('newPassword').isLength({ min: 6 }).withMessage('New password must be at least 6 characters')],
  resetUserPassword
);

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
