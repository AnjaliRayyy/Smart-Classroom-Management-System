const { validationResult } = require('express-validator');
const User = require('../models/User');
const Course = require('../models/Course');

// ─── GET /api/users  (admin only) ────────────────────────────────────────────
const listUsers = async (req, res, next) => {
  try {
    const { role, approved } = req.query;
    const filter = {};
    if (role) filter.role = role;
    if (approved !== undefined) filter.isApproved = approved === 'true';

    const users = await User.find(filter).select('-password').sort({ createdAt: -1 });
    return res.json({ success: true, message: 'Users fetched.', data: users });
  } catch (err) {
    next(err);
  }
};

// ─── POST /api/users  (admin only) ───────────────────────────────────────────
const createUser = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, message: errors.array()[0].msg, data: null });
    }

    const {
      name,
      email,
      rollNumber,
      password,
      role,
      phone,
      department,
      registrationYear,
      academicSession,
      semester,
      employeeId,
      designation,
      qualification,
      isApproved,
    } = req.body;

    const normalizedEmail = email ? email.trim().toLowerCase() : undefined;
    const normalizedRoll = rollNumber ? rollNumber.trim().toUpperCase() : undefined;

    if (role === 'student' && !normalizedRoll) {
      return res.status(400).json({
        success: false,
        message: 'University roll number is required for students.',
        data: null,
      });
    }

    if (!normalizedEmail && !normalizedRoll) {
      return res.status(400).json({
        success: false,
        message: 'Either email or university roll number is required.',
        data: null,
      });
    }

    if (normalizedEmail) {
      const existingEmail = await User.findOne({ email: normalizedEmail });
      if (existingEmail) {
        return res.status(409).json({ success: false, message: 'Email is already registered.', data: null });
      }
    }

    if (normalizedRoll) {
      const existingRoll = await User.findOne({ rollNumber: normalizedRoll });
      if (existingRoll) {
        return res.status(409).json({ success: false, message: 'University roll number is already registered.', data: null });
      }
    }

    const user = await User.create({
      name: name.trim(),
      ...(normalizedEmail ? { email: normalizedEmail } : {}),
      ...(normalizedRoll ? { rollNumber: normalizedRoll } : {}),
      password,
      role,
      isApproved: isApproved !== undefined ? Boolean(isApproved) : true,
      ...(phone ? { phone: phone.trim() } : {}),
      ...(department ? { department: department.trim() } : {}),
      ...(role === 'student' && registrationYear ? { registrationYear: Number(registrationYear) } : {}),
      ...(role === 'student' && academicSession ? { academicSession: academicSession.trim() } : {}),
      ...(role === 'student' && semester ? { semester: semester.trim() } : {}),
      ...(role === 'teacher' && employeeId ? { employeeId: employeeId.trim().toUpperCase() } : {}),
      ...(role === 'teacher' && designation ? { designation: designation.trim() } : {}),
      ...(role === 'teacher' && qualification ? { qualification: qualification.trim() } : {}),
    });

    const created = await User.findById(user._id).select('-password');
    return res.status(201).json({ success: true, message: 'User created successfully.', data: created });
  } catch (err) {
    next(err);
  }
};

// ─── PATCH /api/users/:id/approve  (admin only) ───────────────────────────────
const approveUser = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id).select('-password');
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found.', data: null });
    }
    if (user.role === 'admin') {
      return res.status(400).json({ success: false, message: 'Admin approval status cannot be changed.', data: null });
    }
    const nextStatus = req.body?.isApproved !== undefined ? Boolean(req.body.isApproved) : true;
    user.isApproved = nextStatus;
    await user.save();
    return res.json({
      success: true,
      message: nextStatus ? `${user.role} approved.` : `${user.role} suspended.`,
      data: user,
    });
  } catch (err) {
    next(err);
  }
};

// ─── PUT /api/users/:id  (admin only) ─────────────────────────────────────────
const updateUser = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, message: errors.array()[0].msg, data: null });
    }

    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found.', data: null });
    }

    const {
      name,
      email,
      rollNumber,
      phone,
      department,
      role,
      registrationYear,
      academicSession,
      semester,
      employeeId,
      designation,
      qualification,
    } = req.body;

    if (email !== undefined) {
      const normalizedEmail = email ? email.trim().toLowerCase() : undefined;
      if (normalizedEmail) {
        const dup = await User.findOne({ email: normalizedEmail, _id: { $ne: user._id } });
        if (dup) {
          return res.status(409).json({ success: false, message: 'Email is already in use.', data: null });
        }
        user.email = normalizedEmail;
      } else {
        user.email = undefined;
      }
    }

    if (rollNumber !== undefined) {
      const normalizedRoll = rollNumber ? rollNumber.trim().toUpperCase() : undefined;
      if (normalizedRoll) {
        const dupRoll = await User.findOne({ rollNumber: normalizedRoll, _id: { $ne: user._id } });
        if (dupRoll) {
          return res.status(409).json({ success: false, message: 'University roll number is already in use.', data: null });
        }
        user.rollNumber = normalizedRoll;
      } else {
        user.rollNumber = undefined;
      }
    }

    if (name !== undefined && name.trim()) user.name = name.trim();
    if (phone !== undefined) user.phone = phone.trim() || undefined;
    if (department !== undefined) user.department = department.trim() || undefined;
    if (role !== undefined && req.params.id !== req.user._id.toString()) user.role = role;

    if (registrationYear !== undefined) {
      user.registrationYear = registrationYear ? Number(registrationYear) : undefined;
    }
    if (academicSession !== undefined) user.academicSession = academicSession.trim() || undefined;
    if (semester !== undefined) user.semester = semester.trim() || undefined;
    if (employeeId !== undefined) user.employeeId = employeeId.trim() ? employeeId.trim().toUpperCase() : undefined;
    if (designation !== undefined) user.designation = designation.trim() || undefined;
    if (qualification !== undefined) user.qualification = qualification.trim() || undefined;

    await user.save();
    const updated = await User.findById(user._id).select('-password');
    return res.json({ success: true, message: 'User updated.', data: updated });
  } catch (err) {
    next(err);
  }
};

// ─── PATCH /api/users/:id/reset-password  (admin only) ────────────────────────
const resetUserPassword = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, message: errors.array()[0].msg, data: null });
    }

    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found.', data: null });
    }

    user.password = req.body.newPassword;
    await user.save();

    return res.json({ success: true, message: 'Password reset successfully.', data: null });
  } catch (err) {
    next(err);
  }
};

// ─── POST /api/users/enroll  (admin only) ─────────────────────────────────────
// Enroll a student into a course (bidirectional update)
const enrollStudent = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, message: errors.array()[0].msg, data: null });
    }

    const { studentId, courseId } = req.body;

    const student = await User.findById(studentId);
    if (!student || student.role !== 'student') {
      return res.status(404).json({ success: false, message: 'Student not found.', data: null });
    }

    const course = await Course.findById(courseId);
    if (!course) {
      return res.status(404).json({ success: false, message: 'Course not found.', data: null });
    }

    // Idempotent: skip if already enrolled
    if (!course.students.includes(studentId)) {
      course.students.push(studentId);
      await course.save();
    }
    if (!student.enrolledCourses.includes(courseId)) {
      student.enrolledCourses.push(courseId);
      await student.save();
    }

    return res.json({ success: true, message: 'Student enrolled in course.', data: null });
  } catch (err) {
    next(err);
  }
};

// ─── DELETE /api/users/enroll  (admin only) ───────────────────────────────────
// Remove a student from a course
const unenrollStudent = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, message: errors.array()[0].msg, data: null });
    }

    const { studentId, courseId } = req.body;

    const student = await User.findById(studentId);
    if (!student || student.role !== 'student') {
      return res.status(404).json({ success: false, message: 'Student not found.', data: null });
    }

    const course = await Course.findById(courseId);
    if (!course) {
      return res.status(404).json({ success: false, message: 'Course not found.', data: null });
    }

    course.students = course.students.filter((id) => id.toString() !== studentId);
    student.enrolledCourses = student.enrolledCourses.filter((id) => id.toString() !== courseId);

    await course.save();
    await student.save();

    return res.json({ success: true, message: 'Student unenrolled from course.', data: null });
  } catch (err) {
    next(err);
  }
};

// ─── DELETE /api/users/:id  (admin only) ──────────────────────────────────────
const deleteUser = async (req, res, next) => {
  try {
    if (req.params.id === req.user._id.toString()) {
      return res.status(400).json({ success: false, message: 'You cannot delete your own admin account.', data: null });
    }

    const user = await User.findByIdAndDelete(req.params.id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found.', data: null });
    }

    if (user.role === 'student') {
      await Course.updateMany({ students: user._id }, { $pull: { students: user._id } });
    }

    return res.json({ success: true, message: 'User deleted.', data: null });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  listUsers,
  createUser,
  approveUser,
  updateUser,
  resetUserPassword,
  enrollStudent,
  unenrollStudent,
  deleteUser,
};
