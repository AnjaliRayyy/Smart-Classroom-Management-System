const express = require('express');
const { body } = require('express-validator');
const {
  uploadMaterial,
  getMaterials,
  downloadMaterial,
  deleteMaterial,
} = require('../controllers/material.controller');
const { authenticate, authorize } = require('../middleware/auth');
const { memoryUpload } = require('../middleware/upload');

const router = express.Router();

router.use(authenticate);

// POST /api/materials (teacher) - upload study material to Cloudinary
router.post(
  '/',
  authorize('teacher'),
  memoryUpload.single('file'),
  [
    body('courseId').isMongoId().withMessage('Valid courseId is required'),
    body('title').trim().notEmpty().withMessage('Title is required'),
  ],
  uploadMaterial
);

// GET /api/materials/course/:courseId
router.get('/course/:courseId', getMaterials);

// GET /api/materials/:id/download
router.get('/:id/download', downloadMaterial);

// DELETE /api/materials/:id (teacher, admin)
router.delete('/:id', authorize('teacher', 'admin'), deleteMaterial);

module.exports = router;
