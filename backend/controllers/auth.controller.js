const jwt = require('jsonwebtoken');
const { validationResult } = require('express-validator');
const User = require('../models/User');

/** Generate a signed JWT for a user */
const generateToken = (user) => {
  return jwt.sign(
    { id: user._id, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: '7d' }
  );
};

// ─── POST /api/auth/register ──────────────────────────────────────────────────
const register = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, message: errors.array()[0].msg, data: null });
    }

    const {
      name,
      email,
      password,
      role,
      rollNumber,
      phone,
      department,
      registrationYear,
      academicSession,
      semester,
      employeeId,
      designation,
      qualification,
    } = req.body;

    // Prevent registering as admin through the public API
    if (role === 'admin') {
      return res.status(400).json({
        success: false,
        message: 'Admin accounts cannot be created through registration.',
        data: null,
      });
    }

    const normalizedEmail = email ? email.trim().toLowerCase() : undefined;
    const normalizedRoll = rollNumber ? rollNumber.trim().toUpperCase() : undefined;

    if (role === 'student' && !normalizedRoll) {
      return res.status(400).json({
        success: false,
        message: 'University roll number is required for student registration.',
        data: null,
      });
    }

    if (!normalizedEmail && !normalizedRoll) {
      return res.status(400).json({
        success: false,
        message: 'Either university roll number or email is required.',
        data: null,
      });
    }

    if (normalizedEmail) {
      const existing = await User.findOne({ email: normalizedEmail });
      if (existing) {
        return res.status(409).json({ success: false, message: 'Email already registered.', data: null });
      }
    }

    if (normalizedRoll) {
      const existingRoll = await User.findOne({ rollNumber: normalizedRoll });
      if (existingRoll) {
        return res.status(409).json({ success: false, message: 'University roll number already registered.', data: null });
      }
    }

    const user = await User.create({
      name,
      ...(normalizedEmail ? { email: normalizedEmail } : {}),
      password,
      role,
      ...(normalizedRoll ? { rollNumber: normalizedRoll } : {}),
      ...(phone ? { phone: phone.trim() } : {}),
      ...(department ? { department: department.trim() } : {}),
      ...(role === 'student' && registrationYear ? { registrationYear: Number(registrationYear) } : {}),
      ...(role === 'student' && academicSession ? { academicSession: academicSession.trim() } : {}),
      ...(role === 'student' && semester ? { semester: semester.trim() } : {}),
      ...(role === 'teacher' && employeeId ? { employeeId: employeeId.trim().toUpperCase() } : {}),
      ...(role === 'teacher' && designation ? { designation: designation.trim() } : {}),
      ...(role === 'teacher' && qualification ? { qualification: qualification.trim() } : {}),
    });

    const message = 'Registration successful. Awaiting admin approval before you can log in.';

    return res.status(201).json({
      success: true,
      message,
      data: {
        id: user._id,
        name: user.name,
        email: user.email || null,
        rollNumber: user.rollNumber || null,
        role: user.role,
      },
    });
  } catch (err) {
    next(err);
  }
};

// ─── POST /api/auth/login ─────────────────────────────────────────────────────
const login = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, message: errors.array()[0].msg, data: null });
    }

    const rawIdentifier = (req.body.identifier || req.body.email || '').trim();
    const { password } = req.body;

    if (!rawIdentifier) {
      return res.status(400).json({
        success: false,
        message: 'Email or university roll number is required.',
        data: null,
      });
    }

    const isEmail = rawIdentifier.includes('@');
    const query = isEmail
      ? { email: rawIdentifier.toLowerCase() }
      : { rollNumber: rawIdentifier.toUpperCase() };

    const user = await User.findOne(query);
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email/roll number or password.',
        data: null,
      });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email/roll number or password.',
        data: null,
      });
    }

    if (!user.isApproved) {
      return res.status(403).json({
        success: false,
        message: 'Your account is pending admin approval.',
        data: null,
      });
    }

    const token = generateToken(user);

    return res.json({
      success: true,
      message: 'Login successful.',
      data: {
        token,
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          rollNumber: user.rollNumber || null,
          role: user.role,
        },
      },
    });
  } catch (err) {
    next(err);
  }
};

// ─── GET /api/auth/me ─────────────────────────────────────────────────────────
const getMe = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id)
      .select('-password')
      .populate('enrolledCourses', 'code name');

    return res.json({
      success: true,
      message: 'Profile fetched.',
      data: user || req.user,
    });
  } catch (err) {
    next(err);
  }
};

// ─── PUT /api/auth/profile ────────────────────────────────────────────────────
const updateProfile = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, message: errors.array()[0].msg, data: null });
    }

    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found.', data: null });
    }

    const {
      name,
      rollNumber,
      phone,
      department,
      registrationYear,
      academicSession,
      semester,
      employeeId,
      designation,
      qualification,
      currentPassword,
      newPassword,
    } = req.body;

    if (name !== undefined && name.trim()) {
      user.name = name.trim();
    }

    if (phone !== undefined) user.phone = phone.trim() || undefined;
    if (department !== undefined) user.department = department.trim() || undefined;

    if (user.role === 'student') {
      if (registrationYear !== undefined) {
        user.registrationYear = registrationYear ? Number(registrationYear) : undefined;
      }
      if (academicSession !== undefined) user.academicSession = academicSession.trim() || undefined;
      if (semester !== undefined) user.semester = semester.trim() || undefined;
    }

    if (user.role === 'teacher') {
      if (employeeId !== undefined) user.employeeId = employeeId.trim() ? employeeId.trim().toUpperCase() : undefined;
      if (designation !== undefined) user.designation = designation.trim() || undefined;
      if (qualification !== undefined) user.qualification = qualification.trim() || undefined;
    }

    if (rollNumber !== undefined) {
      const normalizedRoll = rollNumber.trim().toUpperCase();
      if (normalizedRoll) {
        const duplicate = await User.findOne({ rollNumber: normalizedRoll, _id: { $ne: user._id } });
        if (duplicate) {
          return res.status(409).json({
            success: false,
            message: 'University roll number is already in use.',
            data: null,
          });
        }
        user.rollNumber = normalizedRoll;
      } else {
        user.rollNumber = undefined;
      }
    }

    if (newPassword) {
      if (!currentPassword) {
        return res.status(400).json({
          success: false,
          message: 'Current password is required to set a new password.',
          data: null,
        });
      }
      const isMatch = await user.comparePassword(currentPassword);
      if (!isMatch) {
        return res.status(400).json({
          success: false,
          message: 'Current password is incorrect.',
          data: null,
        });
      }
      user.password = newPassword;
    }

    await user.save();

    const updated = await User.findById(user._id)
      .select('-password')
      .populate('enrolledCourses', 'code name');

    return res.json({
      success: true,
      message: 'Profile updated successfully.',
      data: updated,
    });
  } catch (err) {
    next(err);
  }
};

module.exports = { register, login, getMe, updateProfile };
