const { validationResult } = require('express-validator');
const Result = require('../models/Result');
const Course = require('../models/Course');
const { createAutoAnnouncement } = require('../utils/autoAnnounce');

// ─── POST /api/results  (teacher) ────────────────────────────────────────────
const createResult = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, message: errors.array()[0].msg, data: null });
    }

    const { courseId, examName, maxMarks, entries } = req.body;

    const course = await Course.findById(courseId);
    if (!course) {
      return res.status(404).json({ success: false, message: 'Course not found.', data: null });
    }
    if (course.teacher.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'You can only enter results for your own courses.', data: null });
    }

    // Validate marks don't exceed maxMarks
    for (const entry of entries) {
      if (entry.marks > maxMarks) {
        return res.status(400).json({
          success: false,
          message: `Marks for a student (${entry.marks}) exceed max marks (${maxMarks}).`,
          data: null,
        });
      }
    }

    const result = await Result.create({
      course: courseId,
      examName,
      maxMarks,
      entries,
      published: Boolean(req.body.published),
      createdBy: req.user._id,
    });

    if (result.published) {
      await createAutoAnnouncement({
        title: `Exam Results Published: ${result.examName}`,
        message: `Results for "${result.examName}" (${course.code} — ${course.name}, Max Marks: ${result.maxMarks}) have been published.`,
        postedBy: req.user._id,
        course: courseId,
      });
    }

    return res.status(201).json({ success: true, message: 'Results created.', data: result });
  } catch (err) {
    next(err);
  }
};

// ─── PATCH /api/results/:id/publish  (teacher) ───────────────────────────────
const publishResult = async (req, res, next) => {
  try {
    const result = await Result.findById(req.params.id);
    if (!result) {
      return res.status(404).json({ success: false, message: 'Result not found.', data: null });
    }
    if (result.createdBy.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Access denied.', data: null });
    }
    result.published = req.body.published !== undefined ? Boolean(req.body.published) : true;
    await result.save();
    await result.populate([
      { path: 'course', select: 'code name' },
      { path: 'entries.student', select: 'name email rollNumber' },
    ]);

    if (result.published) {
      await createAutoAnnouncement({
        title: `Exam Results Published: ${result.examName}`,
        message: `Results for "${result.examName}" (${result.course?.code || ''} — ${result.course?.name || ''}, Max Marks: ${result.maxMarks}) have been published.`,
        postedBy: req.user._id,
        course: result.course?._id || result.course,
      });
    }

    return res.json({
      success: true,
      message: result.published ? 'Results published.' : 'Results unpublished.',
      data: result,
    });
  } catch (err) {
    next(err);
  }
};

// ─── GET /api/results/course/:courseId  (teacher, admin) ─────────────────────
const getCourseResults = async (req, res, next) => {
  try {
    const { courseId } = req.params;

    const course = await Course.findById(courseId);
    if (!course) {
      return res.status(404).json({ success: false, message: 'Course not found.', data: null });
    }
    if (req.user.role === 'teacher' && course.teacher.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Access denied.', data: null });
    }

    const results = await Result.find({ course: courseId })
      .populate('course', 'code name')
      .populate('entries.student', 'name email rollNumber')
      .sort({ createdAt: -1 });

    return res.json({ success: true, message: 'Results fetched.', data: results });
  } catch (err) {
    next(err);
  }
};

// ─── GET /api/results/my  (student) ──────────────────────────────────────────
// Student sees only their own marks in published results
const getMyResults = async (req, res, next) => {
  try {
    const studentId = req.user._id;

    // Get courses student is enrolled in
    const courses = await Course.find({ students: studentId }).select('_id code name');
    const courseIds = courses.map((c) => c._id);

    const allResults = await Result.find({
      course: { $in: courseIds },
      published: true,
    }).populate('course', 'code name');

    // Filter to only show student's own entry
    const myResults = allResults.map((r) => {
      const myEntry = r.entries.find((e) => e.student.toString() === studentId.toString());
      return {
        _id: r._id,
        course: r.course,
        examName: r.examName,
        maxMarks: r.maxMarks,
        myMarks: myEntry ? myEntry.marks : null,
        percentage: myEntry ? parseFloat(((myEntry.marks / r.maxMarks) * 100).toFixed(2)) : null,
        createdAt: r.createdAt,
      };
    });

    return res.json({ success: true, message: 'Your results fetched.', data: myResults });
  } catch (err) {
    next(err);
  }
};

// ─── PUT /api/results/:id  (teacher) ─────────────────────────────────────────
const updateResult = async (req, res, next) => {
  try {
    const result = await Result.findById(req.params.id);
    if (!result) {
      return res.status(404).json({ success: false, message: 'Result not found.', data: null });
    }
    if (result.createdBy.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Access denied.', data: null });
    }
    if (result.published) {
      return res.status(400).json({ success: false, message: 'Cannot edit published results.', data: null });
    }

    const { entries, maxMarks, examName } = req.body;
    const effectiveMaxMarks = maxMarks !== undefined ? Number(maxMarks) : result.maxMarks;
    const entriesToCheck = entries || result.entries;

    for (const entry of entriesToCheck) {
      if (entry.marks > effectiveMaxMarks) {
        return res.status(400).json({
          success: false,
          message: `Marks for a student (${entry.marks}) exceed max marks (${effectiveMaxMarks}).`,
          data: null,
        });
      }
    }

    if (examName) result.examName = examName;
    if (maxMarks !== undefined) result.maxMarks = effectiveMaxMarks;
    if (entries) result.entries = entries;

    await result.save();
    await result.populate([
      { path: 'course', select: 'code name' },
      { path: 'entries.student', select: 'name email rollNumber' },
    ]);
    return res.json({ success: true, message: 'Results updated.', data: result });
  } catch (err) {
    next(err);
  }
};

module.exports = { createResult, publishResult, getCourseResults, getMyResults, updateResult };
