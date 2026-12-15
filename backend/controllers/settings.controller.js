const { validationResult } = require('express-validator');
const Settings = require('../models/Settings');
const { getAttendanceThreshold } = require('../models/Settings');

// ─── GET /api/settings  (authenticated) ───────────────────────────────────────
const getSettings = async (req, res, next) => {
  try {
    const attendanceThreshold = await getAttendanceThreshold();
    return res.json({
      success: true,
      message: 'Settings fetched.',
      data: { attendanceThreshold },
    });
  } catch (err) {
    next(err);
  }
};

// ─── PUT /api/settings  (admin only) ──────────────────────────────────────────
const updateSettings = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, message: errors.array()[0].msg, data: null });
    }

    const threshold = Number(req.body.attendanceThreshold);
    const updated = await Settings.findOneAndUpdate(
      { key: 'global' },
      { $set: { attendanceThreshold: threshold } },
      { new: true, upsert: true, runValidators: true }
    );

    return res.json({
      success: true,
      message: `Attendance threshold updated to ${updated.attendanceThreshold}%.`,
      data: { attendanceThreshold: updated.attendanceThreshold },
    });
  } catch (err) {
    next(err);
  }
};

module.exports = { getSettings, updateSettings };
