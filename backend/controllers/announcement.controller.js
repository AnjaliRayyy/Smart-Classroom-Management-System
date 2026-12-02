const { validationResult } = require('express-validator');
const Announcement = require('../models/Announcement');
const Course = require('../models/Course');

// ─── POST /api/announcements  (teacher, admin) ────────────────────────────────
const createAnnouncement = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, message: errors.array()[0].msg, data: null });
    }

    const { title, message, courseId } = req.body;

    // Teacher: courseId is required; must be their course
    if (req.user.role === 'teacher') {
      if (!courseId) {
        return res.status(400).json({ success: false, message: 'Teachers must specify a course for announcements.', data: null });
      }
      const course = await Course.findById(courseId);
      if (!course || course.teacher.toString() !== req.user._id.toString()) {
        return res.status(403).json({ success: false, message: 'You can only post announcements for your own courses.', data: null });
      }
    }

    // Admin: courseId is optional (null = general)
    const announcement = await Announcement.create({
      title,
      message,
      postedBy: req.user._id,
      course: courseId || null,
    });

    return res.status(201).json({ success: true, message: 'Announcement created.', data: announcement });
  } catch (err) {
    next(err);
  }
};

// ─── GET /api/announcements ───────────────────────────────────────────────────
const getAnnouncements = async (req, res, next) => {
  try {
    let filter = {};

    if (req.user.role === 'student') {
      // Student sees: general announcements + announcements for their courses
      const courses = await Course.find({ students: req.user._id }).select('_id');
      const courseIds = courses.map((c) => c._id);
      filter = { $or: [{ course: null }, { course: { $in: courseIds } }] };
    } else if (req.user.role === 'teacher') {
      // Teacher sees: general + announcements for their courses
      const courses = await Course.find({ teacher: req.user._id }).select('_id');
      const courseIds = courses.map((c) => c._id);
      filter = { $or: [{ course: null }, { course: { $in: courseIds } }] };
    }
    // Admin sees all

    const announcements = await Announcement.find(filter)
      .populate('postedBy', 'name role')
      .populate('course', 'code name')
      .sort({ createdAt: -1 });

    return res.json({ success: true, message: 'Announcements fetched.', data: announcements });
  } catch (err) {
    next(err);
  }
};

// ─── DELETE /api/announcements/:id  (admin or poster) ────────────────────────
const deleteAnnouncement = async (req, res, next) => {
  try {
    const ann = await Announcement.findById(req.params.id);
    if (!ann) {
      return res.status(404).json({ success: false, message: 'Announcement not found.', data: null });
    }
    if (ann.postedBy.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Access denied.', data: null });
    }
    await ann.deleteOne();
    return res.json({ success: true, message: 'Announcement deleted.', data: null });
  } catch (err) {
    next(err);
  }
};

module.exports = { createAnnouncement, getAnnouncements, deleteAnnouncement };
