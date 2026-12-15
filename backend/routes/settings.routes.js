const express = require('express');
const { body } = require('express-validator');
const { getSettings, updateSettings } = require('../controllers/settings.controller');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();

router.use(authenticate);

// GET /api/settings
router.get('/', getSettings);

// PUT /api/settings (admin only)
router.put(
  '/',
  authorize('admin'),
  [
    body('attendanceThreshold')
      .isFloat({ min: 0, max: 100 })
      .withMessage('Attendance threshold must be between 0 and 100'),
  ],
  updateSettings
);

module.exports = router;
