const mongoose = require('mongoose');

const materialSchema = new mongoose.Schema(
  {
    course: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Course',
      required: [true, 'Course is required'],
    },
    title: {
      type: String,
      required: [true, 'Title is required'],
      trim: true,
    },
    // Stored filename on disk (legacy) or Cloudinary public_id
    filename: {
      type: String,
    },
    // Cloudinary secure URL (production storage)
    fileUrl: {
      type: String,
    },
    cloudinaryId: {
      type: String,
    },
    resourceType: {
      type: String,
      enum: ['image', 'raw'],
      default: 'raw',
    },
    mimeType: {
      type: String,
    },
    fileSize: {
      type: Number,
    },
    // Original file name as uploaded by the teacher
    originalName: {
      type: String,
      required: true,
    },
    uploadedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Material', materialSchema);
