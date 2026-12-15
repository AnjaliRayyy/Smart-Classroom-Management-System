const { validationResult } = require('express-validator');
const Assignment = require('../models/Assignment');
const Course = require('../models/Course');
const { createAutoAnnouncement } = require('../utils/autoAnnounce');

// ─── POST /api/assignments  (teacher) ─────────────────────────────────────────
const createAssignment = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, message: errors.array()[0].msg, data: null });
    }

    const { courseId, title, description, dueDate, maxMarks } = req.body;

    const course = await Course.findById(courseId);
    if (!course) {
      return res.status(404).json({ success: false, message: 'Course not found.', data: null });
    }
    if (course.teacher.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'You can only create assignments for your own courses.', data: null });
    }

    const assignment = await Assignment.create({
      course: courseId,
      title,
      description,
      dueDate: new Date(dueDate),
      maxMarks,
      createdBy: req.user._id,
    });

    await createAutoAnnouncement({
      title: `New Assignment: ${assignment.title}`,
      message: `A new assignment "${assignment.title}" has been posted for ${course.code} — ${course.name}. Due: ${new Date(dueDate).toLocaleDateString()} (Max Marks: ${maxMarks}).${description ? ` ${description}` : ''}`,
      postedBy: req.user._id,
      course: courseId,
    });

    return res.status(201).json({ success: true, message: 'Assignment created.', data: assignment });
  } catch (err) {
    next(err);
  }
};

// ─── GET /api/assignments/course/:courseId ────────────────────────────────────
const getCourseAssignments = async (req, res, next) => {
  try {
    const { courseId } = req.params;

    const course = await Course.findById(courseId);
    if (!course) {
      return res.status(404).json({ success: false, message: 'Course not found.', data: null });
    }

    // Access check
    if (req.user.role === 'teacher' && course.teacher.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Access denied.', data: null });
    }
    if (req.user.role === 'student' && !course.students.some((s) => s.toString() === req.user._id.toString())) {
      return res.status(403).json({ success: false, message: 'Access denied.', data: null });
    }

    const assignments = await Assignment.find({ course: courseId })
      .populate('createdBy', 'name')
      .sort({ dueDate: 1 });

    // For students: only show their own submission details
    const result = assignments.map((a) => {
      const obj = a.toObject();
      if (req.user.role === 'student') {
        obj.mySubmission = obj.submissions.find(
          (s) => s.student.toString() === req.user._id.toString()
        ) || null;
        delete obj.submissions;
      }
      return obj;
    });

    return res.json({ success: true, message: 'Assignments fetched.', data: result });
  } catch (err) {
    next(err);
  }
};

// ─── POST /api/assignments/:id/submit  (student) ──────────────────────────────
const submitAssignment = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'No file uploaded.', data: null });
    }

    const assignment = await Assignment.findById(req.params.id);
    if (!assignment) {
      return res.status(404).json({ success: false, message: 'Assignment not found.', data: null });
    }

    // Check student is enrolled
    const course = await Course.findById(assignment.course);
    if (!course.students.some((s) => s.toString() === req.user._id.toString())) {
      return res.status(403).json({ success: false, message: 'You are not enrolled in this course.', data: null });
    }

    // Prevent duplicate submissions
    const alreadySubmitted = assignment.submissions.some(
      (s) => s.student.toString() === req.user._id.toString()
    );
    if (alreadySubmitted) {
      return res.status(409).json({ success: false, message: 'You have already submitted this assignment.', data: null });
    }

    const isLate = new Date() > new Date(assignment.dueDate);

    assignment.submissions.push({
      student: req.user._id,
      file: req.file.filename,
      originalName: req.file.originalname,
      submittedAt: new Date(),
      isLate,
    });

    await assignment.save();

    return res.status(201).json({
      success: true,
      message: isLate ? 'Assignment submitted (late submission noted).' : 'Assignment submitted successfully.',
      data: { isLate },
    });
  } catch (err) {
    next(err);
  }
};

// ─── PATCH /api/assignments/:id/grade/:studentId  (teacher) ───────────────────
const gradeSubmission = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, message: errors.array()[0].msg, data: null });
    }

    const assignment = await Assignment.findById(req.params.id);
    if (!assignment) {
      return res.status(404).json({ success: false, message: 'Assignment not found.', data: null });
    }

    const course = await Course.findById(assignment.course);
    if (course.teacher.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Access denied.', data: null });
    }

    const { marks, feedback } = req.body;

    if (marks > assignment.maxMarks) {
      return res.status(400).json({
        success: false,
        message: `Marks cannot exceed max marks (${assignment.maxMarks}).`,
        data: null,
      });
    }

    const submission = assignment.submissions.find(
      (s) => s.student.toString() === req.params.studentId
    );
    if (!submission) {
      return res.status(404).json({ success: false, message: 'Submission not found.', data: null });
    }

    submission.marks = marks;
    submission.feedback = feedback || '';
    submission.graded = true;
    await assignment.save();

    return res.json({ success: true, message: 'Submission graded.', data: submission });
  } catch (err) {
    next(err);
  }
};

// ─── GET /api/assignments/:id/submissions/:subId/download ───────────────────
const downloadSubmission = async (req, res, next) => {
  try {
    const path = require('path');
    const fs = require('fs');

    const assignment = await Assignment.findById(req.params.id);
    if (!assignment) {
      return res.status(404).json({ success: false, message: 'Assignment not found.', data: null });
    }

    const submission = assignment.submissions.id(req.params.subId);
    if (!submission) {
      return res.status(404).json({ success: false, message: 'Submission not found.', data: null });
    }

    const course = await Course.findById(assignment.course);
    const isTeacher =
      req.user.role === 'teacher' && course && course.teacher.toString() === req.user._id.toString();
    const isAdmin = req.user.role === 'admin';
    const isOwnerStudent =
      req.user.role === 'student' && submission.student.toString() === req.user._id.toString();

    if (!isTeacher && !isAdmin && !isOwnerStudent) {
      return res.status(403).json({ success: false, message: 'Access denied.', data: null });
    }

    const filePath = path.join(__dirname, '..', 'uploads', submission.file);
    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ success: false, message: 'File not found on server.', data: null });
    }

    return res.download(filePath, submission.originalName || submission.file);
  } catch (err) {
    next(err);
  }
};

// ─── DELETE /api/assignments/:id  (teacher) ───────────────────────────────────
const deleteAssignment = async (req, res, next) => {
  try {
    const assignment = await Assignment.findById(req.params.id);
    if (!assignment) {
      return res.status(404).json({ success: false, message: 'Assignment not found.', data: null });
    }
    const course = await Course.findById(assignment.course);
    if (course.teacher.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Access denied.', data: null });
    }
    await assignment.deleteOne();
    return res.json({ success: true, message: 'Assignment deleted.', data: null });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  createAssignment,
  getCourseAssignments,
  submitAssignment,
  gradeSubmission,
  downloadSubmission,
  deleteAssignment,
};
