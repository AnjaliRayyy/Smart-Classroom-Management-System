const { validationResult } = require('express-validator');
const Attendance = require('../models/Attendance');
const Timetable = require('../models/Timetable');
const Course = require('../models/Course');

// ─── POST /api/attendance  (teacher) ─────────────────────────────────────────
// Mark attendance for a session
const markAttendance = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, message: errors.array()[0].msg, data: null });
    }

    const { timetableSlotId, sessionDate, records } = req.body;
    // sessionDate expected as ISO string "YYYY-MM-DD"

    // Validate the slot exists and belongs to this teacher
    const slot = await Timetable.findById(timetableSlotId);
    if (!slot) {
      return res.status(404).json({ success: false, message: 'Timetable slot not found.', data: null });
    }
    if (slot.teacher.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'You can only mark attendance for your own slots.', data: null });
    }

    // No future dates
    const date = new Date(sessionDate);
    date.setHours(0, 0, 0, 0);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    if (date > today) {
      return res.status(400).json({ success: false, message: 'Cannot mark attendance for a future date.', data: null });
    }

    // No duplicate sessions
    const existing = await Attendance.findOne({ timetableSlot: timetableSlotId, sessionDate: date });
    if (existing) {
      return res.status(409).json({
        success: false,
        message: 'Attendance for this slot on this date has already been marked.',
        data: null,
      });
    }

    const attendance = await Attendance.create({
      course: slot.course,
      timetableSlot: timetableSlotId,
      sessionDate: date,
      records,
      markedBy: req.user._id,
    });

    return res.status(201).json({ success: true, message: 'Attendance marked successfully.', data: attendance });
  } catch (err) {
    next(err);
  }
};

// ─── GET /api/attendance/course/:courseId  (teacher) ─────────────────────────
// Teacher: view all attendance records for a course + per-student summary
const getCourseAttendance = async (req, res, next) => {
  try {
    const { courseId } = req.params;

    const course = await Course.findById(courseId).populate('students', 'name email');
    if (!course) {
      return res.status(404).json({ success: false, message: 'Course not found.', data: null });
    }
    if (course.teacher.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Access denied.', data: null });
    }

    const sessions = await Attendance.find({ course: courseId })
      .populate('timetableSlot', 'day startTime endTime')
      .populate('records.student', 'name email rollNumber')
      .sort({ sessionDate: -1 });

    const totalSessions = sessions.length;

    // Build per-student summary
    const studentSummary = {};
    for (const student of course.students) {
      studentSummary[student._id.toString()] = {
        student: { id: student._id, name: student.name, email: student.email },
        present: 0,
        absent: 0,
        total: totalSessions,
        percentage: 0,
        lowAttendance: false,
      };
    }

    for (const session of sessions) {
      for (const record of session.records) {
        const sid = record.student.toString();
        if (studentSummary[sid]) {
          if (record.status === 'Present') studentSummary[sid].present++;
          else studentSummary[sid].absent++;
        }
      }
    }

    // Calculate percentages
    for (const sid of Object.keys(studentSummary)) {
      const s = studentSummary[sid];
      s.percentage = totalSessions > 0 ? parseFloat(((s.present / totalSessions) * 100).toFixed(2)) : 0;
      s.lowAttendance = s.percentage < 75;
    }

    return res.json({
      success: true,
      message: 'Course attendance fetched.',
      data: { sessions, studentSummary: Object.values(studentSummary) },
    });
  } catch (err) {
    next(err);
  }
};

// ─── GET /api/attendance/my  (student) ───────────────────────────────────────
// Student: view their own attendance across all enrolled courses
const getMyAttendance = async (req, res, next) => {
  try {
    const studentId = req.user._id;

    const courses = await Course.find({ students: studentId }).select('_id code name');

    const result = [];

    for (const course of courses) {
      const sessions = await Attendance.find({ course: course._id }).sort({ sessionDate: -1 });
      const totalSessions = sessions.length;
      let present = 0;

      const sessionHistory = sessions.map((session) => {
        const record = session.records.find((r) => r.student.toString() === studentId.toString());
        const status = record ? record.status : 'Absent';
        if (status === 'Present') present++;
        return {
          _id: session._id,
          date: session.sessionDate,
          status,
        };
      });

      const percentage = totalSessions > 0 ? parseFloat(((present / totalSessions) * 100).toFixed(2)) : 0;

      result.push({
        course: { _id: course._id, id: course._id, code: course.code, name: course.name },
        present,
        total: totalSessions,
        percentage,
        lowAttendance: percentage < 75,
        sessions: sessionHistory,
      });
    }

    return res.json({ success: true, message: 'Your attendance fetched.', data: result });
  } catch (err) {
    next(err);
  }
};

// ─── PUT /api/attendance/:id  (teacher) ──────────────────────────────────────
// Update records for a session (corrections)
const updateAttendance = async (req, res, next) => {
  try {
    const attendance = await Attendance.findById(req.params.id);
    if (!attendance) {
      return res.status(404).json({ success: false, message: 'Attendance record not found.', data: null });
    }

    const slot = await Timetable.findById(attendance.timetableSlot);
    if (!slot || slot.teacher.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Access denied.', data: null });
    }

    attendance.records = req.body.records;
    await attendance.save();

    return res.json({ success: true, message: 'Attendance updated.', data: attendance });
  } catch (err) {
    next(err);
  }
};

module.exports = { markAttendance, getCourseAttendance, getMyAttendance, updateAttendance };
