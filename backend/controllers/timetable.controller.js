const { validationResult } = require('express-validator');
const Timetable = require('../models/Timetable');
const Course = require('../models/Course');

/**
 * Check whether two time ranges overlap.
 * Times are "HH:MM" strings (24-hour).
 * Two slots overlap when: start1 < end2 AND start2 < end1
 */
const timesOverlap = (start1, end1, start2, end2) => {
  return start1 < end2 && start2 < end1;
};

/**
 * Detect scheduling clashes for a new timetable slot.
 * Returns an error message string if a clash is found, or null.
 */
const detectClash = async (day, startTime, endTime, classroomId, teacherId, excludeId = null) => {
  const baseFilter = { day };
  if (excludeId) baseFilter._id = { $ne: excludeId };

  const existingSlots = await Timetable.find(baseFilter);

  for (const slot of existingSlots) {
    if (!timesOverlap(startTime, endTime, slot.startTime, slot.endTime)) continue;

    if (slot.classroom.toString() === classroomId.toString()) {
      return `Classroom is already booked on ${day} from ${slot.startTime} to ${slot.endTime}.`;
    }
    if (slot.teacher.toString() === teacherId.toString()) {
      return `Teacher is already scheduled on ${day} from ${slot.startTime} to ${slot.endTime}.`;
    }
  }
  return null;
};

// ─── POST /api/timetable  (admin) ────────────────────────────────────────────
const createSlot = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, message: errors.array()[0].msg, data: null });
    }

    const { courseId, teacherId, classroomId, day, startTime, endTime } = req.body;

    if (startTime >= endTime) {
      return res.status(400).json({
        success: false,
        message: 'Start time must be before end time.',
        data: null,
      });
    }

    const clashMessage = await detectClash(day, startTime, endTime, classroomId, teacherId);
    if (clashMessage) {
      return res.status(409).json({ success: false, message: clashMessage, data: null });
    }

    const slot = await Timetable.create({
      course: courseId,
      teacher: teacherId,
      classroom: classroomId,
      day,
      startTime,
      endTime,
    });

    const populated = await slot.populate([
      { path: 'course', select: 'code name' },
      { path: 'teacher', select: 'name email' },
      { path: 'classroom', select: 'roomNumber capacity' },
    ]);

    return res.status(201).json({ success: true, message: 'Timetable slot created.', data: populated });
  } catch (err) {
    next(err);
  }
};

// ─── GET /api/timetable ───────────────────────────────────────────────────────
const getSlots = async (req, res, next) => {
  try {
    let filter = {};

    if (req.user.role === 'teacher') {
      filter.teacher = req.user._id;
    } else if (req.user.role === 'student') {
      // Find courses the student is enrolled in
      const courses = await Course.find({ students: req.user._id }).select('_id');
      const courseIds = courses.map((c) => c._id);
      filter.course = { $in: courseIds };
    }

    const slots = await Timetable.find(filter)
      .populate('course', 'code name')
      .populate('teacher', 'name email')
      .populate('classroom', 'roomNumber capacity')
      .sort({ day: 1, startTime: 1 });

    return res.json({ success: true, message: 'Timetable fetched.', data: slots });
  } catch (err) {
    next(err);
  }
};

// ─── PUT /api/timetable/:id  (admin) ─────────────────────────────────────────
const updateSlot = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, message: errors.array()[0].msg, data: null });
    }

    const existing = await Timetable.findById(req.params.id);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Timetable slot not found.', data: null });
    }

    const day = req.body.day || existing.day;
    const startTime = req.body.startTime || existing.startTime;
    const endTime = req.body.endTime || existing.endTime;
    const classroomId = req.body.classroomId || existing.classroom;
    const teacherId = req.body.teacherId || existing.teacher;

    if (startTime >= endTime) {
      return res.status(400).json({ success: false, message: 'Start time must be before end time.', data: null });
    }

    const clashMessage = await detectClash(day, startTime, endTime, classroomId, teacherId, req.params.id);
    if (clashMessage) {
      return res.status(409).json({ success: false, message: clashMessage, data: null });
    }

    const updated = await Timetable.findByIdAndUpdate(
      req.params.id,
      { day, startTime, endTime, classroom: classroomId, teacher: teacherId },
      { new: true, runValidators: true }
    ).populate([
      { path: 'course', select: 'code name' },
      { path: 'teacher', select: 'name email' },
      { path: 'classroom', select: 'roomNumber capacity' },
    ]);

    return res.json({ success: true, message: 'Timetable slot updated.', data: updated });
  } catch (err) {
    next(err);
  }
};

// ─── DELETE /api/timetable/:id  (admin) ──────────────────────────────────────
const deleteSlot = async (req, res, next) => {
  try {
    const slot = await Timetable.findByIdAndDelete(req.params.id);
    if (!slot) {
      return res.status(404).json({ success: false, message: 'Timetable slot not found.', data: null });
    }
    return res.json({ success: true, message: 'Timetable slot deleted.', data: null });
  } catch (err) {
    next(err);
  }
};

module.exports = { createSlot, getSlots, updateSlot, deleteSlot };
