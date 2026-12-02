const { validationResult } = require('express-validator');
const Classroom = require('../models/Classroom');

// ─── POST /api/classrooms  (admin) ───────────────────────────────────────────
const createClassroom = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, message: errors.array()[0].msg, data: null });
    }
    const { roomNumber, capacity, description } = req.body;
    const classroom = await Classroom.create({ roomNumber, capacity, description });
    return res.status(201).json({ success: true, message: 'Classroom created.', data: classroom });
  } catch (err) {
    next(err);
  }
};

// ─── GET /api/classrooms ─────────────────────────────────────────────────────
const getClassrooms = async (req, res, next) => {
  try {
    const classrooms = await Classroom.find().sort({ roomNumber: 1 });
    return res.json({ success: true, message: 'Classrooms fetched.', data: classrooms });
  } catch (err) {
    next(err);
  }
};

// ─── GET /api/classrooms/:id ─────────────────────────────────────────────────
const getClassroom = async (req, res, next) => {
  try {
    const classroom = await Classroom.findById(req.params.id);
    if (!classroom) {
      return res.status(404).json({ success: false, message: 'Classroom not found.', data: null });
    }
    return res.json({ success: true, message: 'Classroom fetched.', data: classroom });
  } catch (err) {
    next(err);
  }
};

// ─── PUT /api/classrooms/:id  (admin) ────────────────────────────────────────
const updateClassroom = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, message: errors.array()[0].msg, data: null });
    }
    const classroom = await Classroom.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!classroom) {
      return res.status(404).json({ success: false, message: 'Classroom not found.', data: null });
    }
    return res.json({ success: true, message: 'Classroom updated.', data: classroom });
  } catch (err) {
    next(err);
  }
};

// ─── DELETE /api/classrooms/:id  (admin) ─────────────────────────────────────
const deleteClassroom = async (req, res, next) => {
  try {
    const classroom = await Classroom.findByIdAndDelete(req.params.id);
    if (!classroom) {
      return res.status(404).json({ success: false, message: 'Classroom not found.', data: null });
    }
    return res.json({ success: true, message: 'Classroom deleted.', data: null });
  } catch (err) {
    next(err);
  }
};

module.exports = { createClassroom, getClassrooms, getClassroom, updateClassroom, deleteClassroom };
