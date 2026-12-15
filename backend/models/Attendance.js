const mongoose = require('mongoose');

const attendanceRecordSchema = new mongoose.Schema(
  {
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    status: {
      type: String,
      enum: ['Present', 'Absent'],
      required: true,
    },
  },
  { _id: false }
);

const attendanceSchema = new mongoose.Schema(
  {
    course: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Course',
      required: [true, 'Course is required'],
    },
    // Regular timetable slot (required unless isExtraSession is true)
    timetableSlot: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Timetable',
    },
    // Extra classroom booking (used when isExtraSession is true)
    booking: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Booking',
    },
    isExtraSession: {
      type: Boolean,
      default: false,
    },
    // Date of the session (stored as Date, time zeroed out)
    sessionDate: {
      type: Date,
      required: [true, 'Session date is required'],
    },
    // Per-student attendance records for this session
    records: [attendanceRecordSchema],
    markedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  { timestamps: true }
);

// Prevent duplicate attendance for the same regular slot or extra booking on the same day
attendanceSchema.index(
  { timetableSlot: 1, sessionDate: 1 },
  { unique: true, partialFilterExpression: { timetableSlot: { $type: 'objectId' } } }
);
attendanceSchema.index(
  { booking: 1, sessionDate: 1 },
  { unique: true, partialFilterExpression: { booking: { $type: 'objectId' } } }
);

module.exports = mongoose.model('Attendance', attendanceSchema);
