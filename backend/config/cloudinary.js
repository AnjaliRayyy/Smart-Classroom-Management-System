const cloudinary = require('cloudinary').v2;
const path = require('path');

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME?.trim(),
  api_key: process.env.CLOUDINARY_API_KEY?.trim(),
  api_secret: process.env.CLOUDINARY_API_SECRET?.trim(),
});

/**
 * Check whether Cloudinary credentials are configured in environment variables.
 */
const isCloudinaryConfigured = () =>
  Boolean(
    process.env.CLOUDINARY_CLOUD_NAME &&
      process.env.CLOUDINARY_API_KEY &&
      process.env.CLOUDINARY_API_SECRET
  );

/**
 * Upload an in-memory file buffer to Cloudinary.
 * Uses resource_type 'image' for images and 'raw' (with preserved extension) for documents.
 */
const uploadBufferToCloudinary = (buffer, { originalName, mimetype, folder = 'scms/materials' }) => {
  const isImage = mimetype && mimetype.startsWith('image/');
  const ext = path.extname(originalName).toLowerCase();
  const baseName = path
    .basename(originalName, ext)
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .slice(0, 60);
  const uniqueName = `${baseName}-${Date.now()}`;

  const options = {
    folder,
    resource_type: isImage ? 'image' : 'raw',
    public_id: isImage ? uniqueName : `${uniqueName}${ext}`,
    use_filename: false,
    unique_filename: false,
  };

  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(options, (error, result) => {
      if (error) return reject(error);
      resolve(result);
    });
    stream.end(buffer);
  });
};

module.exports = { cloudinary, isCloudinaryConfigured, uploadBufferToCloudinary };
