const mongoose = require('mongoose');

const settingsSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      default: 'global',
      unique: true,
    },
    attendanceThreshold: {
      type: Number,
      default: 75,
      min: 0,
      max: 100,
    },
  },
  { timestamps: true }
);

const Settings = mongoose.model('Settings', settingsSchema);

/**
 * Fetch the configured attendance threshold (defaults to 75 if not yet set).
 */
async function getAttendanceThreshold() {
  const doc = await Settings.findOne({ key: 'global' }).lean();
  return doc && typeof doc.attendanceThreshold === 'number' ? doc.attendanceThreshold : 75;
}

module.exports = Settings;
module.exports.getAttendanceThreshold = getAttendanceThreshold;
