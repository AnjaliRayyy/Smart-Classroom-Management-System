const mongoose = require('mongoose');

const resultEntrySchema = new mongoose.Schema(
  {
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    marks: {
      type: Number,
      required: true,
      min: [0, 'Marks cannot be negative'],
    },
  },
  { _id: false }
);

const resultSchema = new mongoose.Schema(
  {
    course: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Course',
      required: [true, 'Course is required'],
    },
    examName: {
      type: String,
      required: [true, 'Exam name is required'],
      trim: true,
    },
    maxMarks: {
      type: Number,
      required: [true, 'Max marks is required'],
      min: [1, 'Max marks must be at least 1'],
    },
    entries: [resultEntrySchema],
    // When published, students can see their results
    published: {
      type: Boolean,
      default: false,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Result', resultSchema);
