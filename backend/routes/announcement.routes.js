const express = require('express');
const { body } = require('express-validator');
const {
  createAnnouncement,
  getAnnouncements,
  deleteAnnouncement,
} = require('../controllers/announcement.controller');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();

router.use(authenticate);

// POST /api/announcements (teacher, admin)
router.post(
  '/',
  authorize('teacher', 'admin'),
  [
    body('title').trim().notEmpty().withMessage('Title is required'),
    body('message').trim().notEmpty().withMessage('Message is required'),
    body('courseId').optional({ nullable: true }).isMongoId().withMessage('Valid courseId is required'),
  ],
  createAnnouncement
);

// GET /api/announcements
router.get('/', getAnnouncements);

// DELETE /api/announcements/:id (teacher, admin)
router.delete('/:id', authorize('teacher', 'admin'), deleteAnnouncement);

module.exports = router;
