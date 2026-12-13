const express = require('express');
const { body } = require('express-validator');
const { register, login, getMe, updateProfile } = require('../controllers/auth.controller');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

// POST /api/auth/register
router.post(
  '/register',
  [
    body('name').trim().notEmpty().withMessage('Name is required'),
    body('email').optional({ values: 'falsy' }).isEmail().withMessage('Valid email is required').normalizeEmail(),
    body('rollNumber').optional({ values: 'falsy' }).trim().isLength({ min: 2 }).withMessage('Roll number must be at least 2 characters'),
    body('phone').optional({ values: 'falsy' }).trim().isLength({ min: 7, max: 20 }).withMessage('Enter a valid contact number'),
    body('department').optional({ values: 'falsy' }).trim(),
    body('registrationYear').optional({ values: 'falsy' }).isInt({ min: 1990, max: 2100 }).withMessage('Enter a valid registration year'),
    body('academicSession').optional({ values: 'falsy' }).trim(),
    body('semester').optional({ values: 'falsy' }).trim(),
    body('employeeId').optional({ values: 'falsy' }).trim(),
    body('designation').optional({ values: 'falsy' }).trim(),
    body('qualification').optional({ values: 'falsy' }).trim(),
    body('password')
      .isLength({ min: 6 })
      .withMessage('Password must be at least 6 characters'),
    body('role')
      .isIn(['admin', 'teacher', 'student'])
      .withMessage('Role must be admin, teacher, or student'),
  ],
  register
);

// POST /api/auth/login (accepts email or university roll number)
router.post(
  '/login',
  [
    body('identifier').optional().trim(),
    body('email').optional().trim(),
    body('password').notEmpty().withMessage('Password is required'),
  ],
  login
);

// GET /api/auth/me
router.get('/me', authenticate, getMe);

// PUT /api/auth/profile
router.put(
  '/profile',
  authenticate,
  [
    body('name').optional().trim().notEmpty().withMessage('Name cannot be empty'),
    body('rollNumber').optional({ values: 'falsy' }).trim().isLength({ min: 2 }).withMessage('Roll number must be at least 2 characters'),
    body('phone').optional({ values: 'falsy' }).trim().isLength({ min: 7, max: 20 }).withMessage('Enter a valid contact number'),
    body('department').optional({ values: 'falsy' }).trim(),
    body('registrationYear').optional({ values: 'falsy' }).isInt({ min: 1990, max: 2100 }).withMessage('Enter a valid registration year'),
    body('academicSession').optional({ values: 'falsy' }).trim(),
    body('semester').optional({ values: 'falsy' }).trim(),
    body('employeeId').optional({ values: 'falsy' }).trim(),
    body('designation').optional({ values: 'falsy' }).trim(),
    body('qualification').optional({ values: 'falsy' }).trim(),
    body('newPassword').optional({ values: 'falsy' }).isLength({ min: 6 }).withMessage('New password must be at least 6 characters'),
  ],
  updateProfile
);

module.exports = router;
