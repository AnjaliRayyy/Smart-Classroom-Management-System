const { validationResult } = require('express-validator');
const Course = require('../models/Course');
const User = require('../models/User');

// ─── POST /api/courses  (admin) ───────────────────────────────────────────────
const createCourse = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, message: errors.array()[0].msg, data: null });
    }

    const { code, name, description, teacherId } = req.body;

    const teacher = await User.findById(teacherId);
    if (!teacher || teacher.role !== 'teacher') {
      return res.status(404).json({ success: false, message: 'Teacher not found.', data: null });
    }

    const course = await Course.create({ code, name, description, teacher: teacherId });
    return res.status(201).json({ success: true, message: 'Course created.', data: course });
  } catch (err) {
    next(err);
  }
};

// ─── GET /api/courses ─────────────────────────────────────────────────────────
const getCourses = async (req, res, next) => {
  try {
    let courses;

    if (req.user.role === 'admin') {
      courses = await Course.find()
        .populate('teacher', 'name email')
        .populate('students', 'name email rollNumber')
        .sort({ code: 1 });
    } else if (req.user.role === 'teacher') {
      courses = await Course.find({ teacher: req.user._id })
        .populate('students', 'name email rollNumber')
        .sort({ code: 1 });
    } else {
      // Student: only enrolled courses
      courses = await Course.find({ students: req.user._id })
        .populate('teacher', 'name email')
        .sort({ code: 1 });
    }

    return res.json({ success: true, message: 'Courses fetched.', data: courses });
  } catch (err) {
    next(err);
  }
};

// ─── GET /api/courses/:id ─────────────────────────────────────────────────────
const getCourse = async (req, res, next) => {
  try {
    const course = await Course.findById(req.params.id)
      .populate('teacher', 'name email')
      .populate('students', 'name email rollNumber');

    if (!course) {
      return res.status(404).json({ success: false, message: 'Course not found.', data: null });
    }

    // Students can only view courses they're enrolled in
    if (
      req.user.role === 'student' &&
      !course.students.some((s) => s._id.toString() === req.user._id.toString())
    ) {
      return res.status(403).json({ success: false, message: 'Access denied.', data: null });
    }

    return res.json({ success: true, message: 'Course fetched.', data: course });
  } catch (err) {
    next(err);
  }
};

// ─── PUT /api/courses/:id  (admin) ───────────────────────────────────────────
const updateCourse = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, message: errors.array()[0].msg, data: null });
    }

    const { name, description, teacherId } = req.body;
    const update = {};
    if (name) update.name = name;
    if (description !== undefined) update.description = description;
    if (teacherId) {
      const teacher = await User.findById(teacherId);
      if (!teacher || teacher.role !== 'teacher') {
        return res.status(404).json({ success: false, message: 'Teacher not found.', data: null });
      }
      update.teacher = teacherId;
    }

    const course = await Course.findByIdAndUpdate(req.params.id, update, { new: true, runValidators: true });
    if (!course) {
      return res.status(404).json({ success: false, message: 'Course not found.', data: null });
    }

    return res.json({ success: true, message: 'Course updated.', data: course });
  } catch (err) {
    next(err);
  }
};

// ─── DELETE /api/courses/:id  (admin) ────────────────────────────────────────
const deleteCourse = async (req, res, next) => {
  try {
    const course = await Course.findByIdAndDelete(req.params.id);
    if (!course) {
      return res.status(404).json({ success: false, message: 'Course not found.', data: null });
    }
    return res.json({ success: true, message: 'Course deleted.', data: null });
  } catch (err) {
    next(err);
  }
};

module.exports = { createCourse, getCourses, getCourse, updateCourse, deleteCourse };
