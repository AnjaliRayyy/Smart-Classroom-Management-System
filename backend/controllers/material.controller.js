const { validationResult } = require('express-validator');
const path = require('path');
const Material = require('../models/Material');
const Course = require('../models/Course');

// ─── POST /api/materials  (teacher) ──────────────────────────────────────────
const uploadMaterial = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, message: errors.array()[0].msg, data: null });
    }

    if (!req.file) {
      return res.status(400).json({ success: false, message: 'No file uploaded.', data: null });
    }

    const { courseId, title } = req.body;

    const course = await Course.findById(courseId);
    if (!course) {
      return res.status(404).json({ success: false, message: 'Course not found.', data: null });
    }
    if (course.teacher.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'You can only upload materials for your own courses.', data: null });
    }

    const material = await Material.create({
      course: courseId,
      title,
      filename: req.file.filename,
      originalName: req.file.originalname,
      uploadedBy: req.user._id,
    });

    return res.status(201).json({ success: true, message: 'Material uploaded.', data: material });
  } catch (err) {
    next(err);
  }
};

// ─── GET /api/materials/course/:courseId ─────────────────────────────────────
const getMaterials = async (req, res, next) => {
  try {
    const { courseId } = req.params;

    const course = await Course.findById(courseId);
    if (!course) {
      return res.status(404).json({ success: false, message: 'Course not found.', data: null });
    }

    // Access check: teacher of course or enrolled student
    if (
      req.user.role === 'teacher' &&
      course.teacher.toString() !== req.user._id.toString()
    ) {
      return res.status(403).json({ success: false, message: 'Access denied.', data: null });
    }
    if (
      req.user.role === 'student' &&
      !course.students.some((s) => s.toString() === req.user._id.toString())
    ) {
      return res.status(403).json({ success: false, message: 'Access denied. You are not enrolled in this course.', data: null });
    }

    const materials = await Material.find({ course: courseId })
      .populate('uploadedBy', 'name')
      .sort({ createdAt: -1 });

    // Build download URLs
    const baseUrl = `${req.protocol}://${req.get('host')}`;
    const data = materials.map((m) => ({
      ...m.toObject(),
      downloadUrl: `${baseUrl}/uploads/${m.filename}`,
    }));

    return res.json({ success: true, message: 'Materials fetched.', data });
  } catch (err) {
    next(err);
  }
};

// ─── GET /api/materials/:id/download  (authenticated) ────────────────────────
const downloadMaterial = async (req, res, next) => {
  try {
    const material = await Material.findById(req.params.id);
    if (!material) {
      return res.status(404).json({ success: false, message: 'Material not found.', data: null });
    }

    const course = await Course.findById(material.course);
    if (!course) {
      return res.status(404).json({ success: false, message: 'Course not found.', data: null });
    }

    if (
      req.user.role === 'teacher' &&
      course.teacher.toString() !== req.user._id.toString()
    ) {
      return res.status(403).json({ success: false, message: 'Access denied.', data: null });
    }
    if (
      req.user.role === 'student' &&
      !course.students.some((s) => s.toString() === req.user._id.toString())
    ) {
      return res.status(403).json({ success: false, message: 'Access denied.', data: null });
    }

    const fs = require('fs');
    const filePath = path.join(__dirname, '..', 'uploads', material.filename);
    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ success: false, message: 'File not found on server.', data: null });
    }

    return res.download(filePath, material.originalName);
  } catch (err) {
    next(err);
  }
};

// ─── DELETE /api/materials/:id  (teacher) ────────────────────────────────────
const deleteMaterial = async (req, res, next) => {
  try {
    const material = await Material.findById(req.params.id);
    if (!material) {
      return res.status(404).json({ success: false, message: 'Material not found.', data: null });
    }
    if (material.uploadedBy.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Access denied.', data: null });
    }

    // Optionally delete file from disk
    const fs = require('fs');
    const filePath = path.join(__dirname, '..', 'uploads', material.filename);
    if (fs.existsSync(filePath)) fs.unlinkSync(filePath);

    await material.deleteOne();
    return res.json({ success: true, message: 'Material deleted.', data: null });
  } catch (err) {
    next(err);
  }
};

module.exports = { uploadMaterial, getMaterials, downloadMaterial, deleteMaterial };
