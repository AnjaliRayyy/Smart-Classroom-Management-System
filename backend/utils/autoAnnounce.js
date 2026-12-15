const Announcement = require('../models/Announcement');

/**
 * Create a course-specific announcement automatically when a teacher
 * creates an assignment, books an extra class, publishes exam results,
 * or uploads study material.
 */
async function createAutoAnnouncement({ title, message, postedBy, course }) {
  try {
    await Announcement.create({
      title,
      message,
      postedBy,
      course,
    });
  } catch (err) {
    console.error('Auto-announcement failed:', err.message);
  }
}

module.exports = { createAutoAnnouncement };
