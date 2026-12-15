const { validationResult } = require('express-validator');
const Attendance = require('../models/Attendance');
const Timetable = require('../models/Timetable');
const Booking = require('../models/Booking');
const Course = require('../models/Course');
const { getAttendanceThreshold } = require('../models/Settings');

const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

/** Parse "YYYY-MM-DD" (or ISO string) into a local-midnight Date to avoid UTC weekday shifts. */
const parseLocalDate = (dateStr) => {
  const [y, m, d] = String(dateStr).slice(0, 10).split('-').map(Number);
  return new Date(y, m - 1, d);
};

// ─── POST /api/attendance  (teacher) ─────────────────────────────────────────
// Mark attendance for a regular timetable slot OR an extra-session booking
const markAttendance = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, message: errors.array()[0].msg, data: null });
    }

    const { timetableSlotId, bookingId, sessionDate, records } = req.body;

    if (!timetableSlotId && !bookingId) {
      return res.status(400).json({
        success: false,
        message: 'Either a timetable slot or an extra session booking is required.',
        data: null,
      });
    }

    const date = parseLocalDate(sessionDate);
    if (Number.isNaN(date.getTime())) {
      return res.status(400).json({ success: false, message: 'Invalid sessionDate.', data: null });
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    if (date > today) {
      return res.status(400).json({ success: false, message: 'Cannot mark attendance for a future date.', data: null });
    }

    if (bookingId) {
      const booking = await Booking.findById(bookingId);
      if (!booking) {
        return res.status(404).json({ success: false, message: 'Extra session booking not found.', data: null });
      }
      if (booking.teacher.toString() !== req.user._id.toString()) {
        return res.status(403).json({ success: false, message: 'You can only mark attendance for your own bookings.', data: null });
      }

      const bookingYmd = new Date(booking.date).toISOString().slice(0, 10);
      const selectedYmd = String(sessionDate).slice(0, 10);
      if (bookingYmd !== selectedYmd) {
        return res.status(400).json({
          success: false,
          message: `This extra session is booked for ${bookingYmd}, not ${selectedYmd}.`,
          data: null,
        });
      }

      const existing = await Attendance.findOne({ booking: bookingId, sessionDate: date });
      if (existing) {
        return res.status(409).json({
          success: false,
          message: 'Attendance for this extra session has already been marked.',
          data: null,
        });
      }

      const attendance = await Attendance.create({
        course: booking.course,
        booking: bookingId,
        isExtraSession: true,
        sessionDate: date,
        records,
        markedBy: req.user._id,
      });

      return res.status(201).json({ success: true, message: 'Extra session attendance marked successfully.', data: attendance });
    }

    // Regular scheduled timetable slot
    const slot = await Timetable.findById(timetableSlotId);
    if (!slot) {
      return res.status(404).json({ success: false, message: 'Timetable slot not found.', data: null });
    }
    if (slot.teacher.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'You can only mark attendance for your own slots.', data: null });
    }

    const selectedDay = DAY_NAMES[date.getDay()];
    if (selectedDay !== slot.day) {
      return res.status(400).json({
        success: false,
        message: `This class is scheduled on ${slot.day} (selected date is ${selectedDay}). Select a ${slot.day} or use an Extra Session booking.`,
        data: null,
      });
    }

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
      isExtraSession: false,
      sessionDate: date,
      records,
      markedBy: req.user._id,
    });

    return res.status(201).json({ success: true, message: 'Attendance marked successfully.', data: attendance });
  } catch (err) {
    next(err);
  }
};

// ─── GET /api/attendance/course/:courseId  (teacher, admin) ──────────────────
const getCourseAttendance = async (req, res, next) => {
  try {
    const { courseId } = req.params;

    const course = await Course.findById(courseId).populate('students', 'name email rollNumber');
    if (!course) {
      return res.status(404).json({ success: false, message: 'Course not found.', data: null });
    }
    if (course.teacher.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Access denied.', data: null });
    }

    const sessions = await Attendance.find({ course: courseId })
      .populate('timetableSlot', 'day startTime endTime')
      .populate('booking', 'date startTime endTime')
      .populate('records.student', 'name email rollNumber')
      .sort({ sessionDate: -1 });

    const totalSessions = sessions.length;

    // Build per-student summary
    const studentSummary = {};
    for (const student of course.students) {
      studentSummary[student._id.toString()] = {
        student: { id: student._id, name: student.name, email: student.email, rollNumber: student.rollNumber },
        present: 0,
        absent: 0,
        total: totalSessions,
        percentage: 0,
        lowAttendance: false,
      };
    }

    for (const session of sessions) {
      for (const record of session.records) {
        const sid = (record.student?._id || record.student).toString();
        if (studentSummary[sid]) {
          if (record.status === 'Present') studentSummary[sid].present++;
          else studentSummary[sid].absent++;
        }
      }
    }

    // Calculate percentages against configured threshold
    const threshold = await getAttendanceThreshold();
    for (const sid of Object.keys(studentSummary)) {
      const s = studentSummary[sid];
      s.percentage = totalSessions > 0 ? parseFloat(((s.present / totalSessions) * 100).toFixed(2)) : 0;
      s.lowAttendance = totalSessions > 0 && s.percentage < threshold;
    }

    return res.json({
      success: true,
      message: 'Course attendance fetched.',
      data: { sessions, studentSummary: Object.values(studentSummary), threshold },
    });
  } catch (err) {
    next(err);
  }
};

// ─── GET /api/attendance/my  (student) ───────────────────────────────────────
const getMyAttendance = async (req, res, next) => {
  try {
    const studentId = req.user._id;

    const threshold = await getAttendanceThreshold();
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
          isExtraSession: Boolean(session.isExtraSession),
          status,
        };
      });

      const percentage = totalSessions > 0 ? parseFloat(((present / totalSessions) * 100).toFixed(2)) : 0;

      result.push({
        course: { _id: course._id, id: course._id, code: course.code, name: course.name },
        present,
        total: totalSessions,
        percentage,
        threshold,
        lowAttendance: totalSessions > 0 && percentage < threshold,
        sessions: sessionHistory,
      });
    }

    return res.json({ success: true, message: 'Your attendance fetched.', data: result });
  } catch (err) {
    next(err);
  }
};

// ─── PUT /api/attendance/:id  (teacher) ──────────────────────────────────────
// Update records (and optionally sessionDate) for a session
const updateAttendance = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, message: errors.array()[0].msg, data: null });
    }

    const attendance = await Attendance.findById(req.params.id);
    if (!attendance) {
      return res.status(404).json({ success: false, message: 'Attendance record not found.', data: null });
    }

    const slot = attendance.timetableSlot ? await Timetable.findById(attendance.timetableSlot) : null;
    const isOwner =
      attendance.markedBy.toString() === req.user._id.toString() ||
      (slot && slot.teacher.toString() === req.user._id.toString());

    if (!isOwner) {
      return res.status(403).json({ success: false, message: 'Access denied.', data: null });
    }

    if (req.body.sessionDate) {
      const nextDate = parseLocalDate(req.body.sessionDate);
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      if (nextDate > today) {
        return res.status(400).json({ success: false, message: 'Cannot set attendance to a future date.', data: null });
      }
      if (slot && DAY_NAMES[nextDate.getDay()] !== slot.day) {
        return res.status(400).json({
          success: false,
          message: `This class is scheduled on ${slot.day}.`,
          data: null,
        });
      }
      attendance.sessionDate = nextDate;
    }

    attendance.records = req.body.records;
    await attendance.save();

    await attendance.populate([
      { path: 'timetableSlot', select: 'day startTime endTime' },
      { path: 'booking', select: 'date startTime endTime' },
      { path: 'records.student', select: 'name email rollNumber' },
    ]);

    return res.json({ success: true, message: 'Attendance updated.', data: attendance });
  } catch (err) {
    next(err);
  }
};

module.exports = { markAttendance, getCourseAttendance, getMyAttendance, updateAttendance };
