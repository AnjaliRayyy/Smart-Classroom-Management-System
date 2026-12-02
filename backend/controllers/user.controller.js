const { validationResult } = require('express-validator');
const User = require('../models/User');
const Course = require('../models/Course');

// ─── GET /api/users  (admin only) ────────────────────────────────────────────
const listUsers = async (req, res, next) => {
  try {
    const { role, approved } = req.query;
    const filter = {};
    if (role) filter.role = role;
    if (approved !== undefined) filter.isApproved = approved === 'true';

    const users = await User.find(filter).select('-password').sort({ createdAt: -1 });
    return res.json({ success: true, message: 'Users fetched.', data: users });
  } catch (err) {
    next(err);
  }
};

// ─── PATCH /api/users/:id/approve  (admin only) ───────────────────────────────
const approveUser = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id).select('-password');
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found.', data: null });
    }
    if (user.role !== 'teacher') {
      return res.status(400).json({ success: false, message: 'Only teacher accounts require approval.', data: null });
    }
    user.isApproved = true;
    await user.save();
    return res.json({ success: true, message: 'Teacher approved.', data: user });
  } catch (err) {
    next(err);
  }
};

// ─── POST /api/users/enroll  (admin only) ─────────────────────────────────────
// Enroll a student into a course (bidirectional update)
const enrollStudent = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, message: errors.array()[0].msg, data: null });
    }

    const { studentId, courseId } = req.body;

    const student = await User.findById(studentId);
    if (!student || student.role !== 'student') {
      return res.status(404).json({ success: false, message: 'Student not found.', data: null });
    }

    const course = await Course.findById(courseId);
    if (!course) {
      return res.status(404).json({ success: false, message: 'Course not found.', data: null });
    }

    // Idempotent: skip if already enrolled
    if (!course.students.includes(studentId)) {
      course.students.push(studentId);
      await course.save();
    }
    if (!student.enrolledCourses.includes(courseId)) {
      student.enrolledCourses.push(courseId);
      await student.save();
    }

    return res.json({ success: true, message: 'Student enrolled in course.', data: null });
  } catch (err) {
    next(err);
  }
};

// ─── DELETE /api/users/enroll  (admin only) ───────────────────────────────────
// Remove a student from a course
const unenrollStudent = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, message: errors.array()[0].msg, data: null });
    }

    const { studentId, courseId } = req.body;

    const student = await User.findById(studentId);
    if (!student || student.role !== 'student') {
      return res.status(404).json({ success: false, message: 'Student not found.', data: null });
    }

    const course = await Course.findById(courseId);
    if (!course) {
      return res.status(404).json({ success: false, message: 'Course not found.', data: null });
    }

    course.students = course.students.filter((id) => id.toString() !== studentId);
    student.enrolledCourses = student.enrolledCourses.filter((id) => id.toString() !== courseId);

    await course.save();
    await student.save();

    return res.json({ success: true, message: 'Student unenrolled from course.', data: null });
  } catch (err) {
    next(err);
  }
};

// ─── DELETE /api/users/:id  (admin only) ──────────────────────────────────────
const deleteUser = async (req, res, next) => {
  try {
    const user = await User.findByIdAndDelete(req.params.id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found.', data: null });
    }
    return res.json({ success: true, message: 'User deleted.', data: null });
  } catch (err) {
    next(err);
  }
};

module.exports = { listUsers, approveUser, enrollStudent, unenrollStudent, deleteUser };
