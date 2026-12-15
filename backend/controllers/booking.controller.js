const { validationResult } = require('express-validator');
const Booking = require('../models/Booking');
const Timetable = require('../models/Timetable');
const Course = require('../models/Course');
const { createAutoAnnouncement } = require('../utils/autoAnnounce');

/**
 * Check whether two time ranges overlap.
 */
const timesOverlap = (start1, end1, start2, end2) => start1 < end2 && start2 < end1;

/**
 * Check if a classroom is free for a given date/time range.
 * Checks both regular Timetable (by weekday) and existing Bookings (by date).
 */
const isRoomFree = async (classroomId, date, startTime, endTime, excludeBookingId = null) => {
  const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const dayName = dayNames[new Date(date).getDay()];

  // Check regular timetable on that weekday
  const timetableSlots = await Timetable.find({ classroom: classroomId, day: dayName });
  for (const slot of timetableSlots) {
    if (timesOverlap(startTime, endTime, slot.startTime, slot.endTime)) {
      return { free: false, reason: `Classroom has a regular timetable class on ${dayName} from ${slot.startTime} to ${slot.endTime}.` };
    }
  }

  // Check existing bookings on that exact date
  const bookingFilter = { classroom: classroomId, date: new Date(date) };
  if (excludeBookingId) bookingFilter._id = { $ne: excludeBookingId };

  const bookings = await Booking.find(bookingFilter);
  for (const b of bookings) {
    if (timesOverlap(startTime, endTime, b.startTime, b.endTime)) {
      return { free: false, reason: `Classroom is already booked on this date from ${b.startTime} to ${b.endTime}.` };
    }
  }

  return { free: true };
};

// ─── POST /api/bookings  (teacher) ───────────────────────────────────────────
const createBooking = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, message: errors.array()[0].msg, data: null });
    }

    const { courseId, classroomId, date, startTime, endTime } = req.body;

    if (startTime >= endTime) {
      return res.status(400).json({ success: false, message: 'Start time must be before end time.', data: null });
    }

    // Date must not be in the past
    const bookingDate = new Date(date);
    bookingDate.setHours(0, 0, 0, 0);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    if (bookingDate < today) {
      return res.status(400).json({ success: false, message: 'Cannot book a room for a past date.', data: null });
    }

    // Verify course belongs to teacher
    const course = await Course.findById(courseId);
    if (!course || course.teacher.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'You can only book rooms for your own courses.', data: null });
    }

    const { free, reason } = await isRoomFree(classroomId, date, startTime, endTime);
    if (!free) {
      return res.status(409).json({ success: false, message: reason, data: null });
    }

    const booking = await Booking.create({
      course: courseId,
      teacher: req.user._id,
      classroom: classroomId,
      date: bookingDate,
      startTime,
      endTime,
    });

    const populated = await booking.populate([
      { path: 'course', select: 'code name' },
      { path: 'classroom', select: 'roomNumber capacity' },
    ]);

    await createAutoAnnouncement({
      title: `Extra Class Scheduled: ${course.code}`,
      message: `An extra class for ${course.code} — ${course.name} has been scheduled on ${bookingDate.toLocaleDateString()} from ${startTime} to ${endTime} in Room ${populated.classroom?.roomNumber || 'TBA'}.`,
      postedBy: req.user._id,
      course: courseId,
    });

    return res.status(201).json({ success: true, message: 'Classroom booked for extra class.', data: populated });
  } catch (err) {
    next(err);
  }
};

// ─── GET /api/bookings ────────────────────────────────────────────────────────
const getBookings = async (req, res, next) => {
  try {
    let filter = {};
    if (req.user.role === 'teacher') {
      filter.teacher = req.user._id;
    } else if (req.user.role === 'student') {
      const enrolledCourses = await Course.find({ students: req.user._id }).select('_id');
      filter.course = { $in: enrolledCourses.map((c) => c._id) };
    }

    const bookings = await Booking.find(filter)
      .populate('course', 'code name')
      .populate('teacher', 'name email')
      .populate('classroom', 'roomNumber capacity')
      .sort({ date: 1, startTime: 1 });

    return res.json({ success: true, message: 'Bookings fetched.', data: bookings });
  } catch (err) {
    next(err);
  }
};

// ─── DELETE /api/bookings/:id  (teacher who booked, or admin) ────────────────
const deleteBooking = async (req, res, next) => {
  try {
    const booking = await Booking.findById(req.params.id);
    if (!booking) {
      return res.status(404).json({ success: false, message: 'Booking not found.', data: null });
    }
    if (booking.teacher.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Access denied.', data: null });
    }
    await booking.deleteOne();
    return res.json({ success: true, message: 'Booking cancelled.', data: null });
  } catch (err) {
    next(err);
  }
};

// ─── GET /api/bookings/free-rooms  (teacher) ─────────────────────────────────
// Check which classrooms are free for a given date and time range
const getFreeRooms = async (req, res, next) => {
  try {
    const { date, startTime, endTime } = req.query;
    if (!date || !startTime || !endTime) {
      return res.status(400).json({ success: false, message: 'date, startTime, and endTime are required.', data: null });
    }

    const Classroom = require('../models/Classroom');
    const allRooms = await Classroom.find();

    const freeRooms = [];
    for (const room of allRooms) {
      const { free } = await isRoomFree(room._id, date, startTime, endTime);
      if (free) freeRooms.push(room);
    }

    return res.json({ success: true, message: 'Free rooms fetched.', data: freeRooms });
  } catch (err) {
    next(err);
  }
};

module.exports = { createBooking, getBookings, deleteBooking, getFreeRooms };
