const fs = require('fs');
const path = require('path');
const multer = require('multer');
const { v2: cloudinary } = require('cloudinary');
const env = require('../config/env');

if (env.cloudinary.enabled) {
  cloudinary.config({
    cloud_name: env.cloudinary.cloudName,
    api_key: env.cloudinary.apiKey,
    api_secret: env.cloudinary.apiSecret
  });
}

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const allowed = ['image/jpeg', 'image/png', 'image/webp', 'image/svg+xml'];
    if (!allowed.includes(file.mimetype)) {
      return cb(new Error('Only JPEG, PNG, WebP, or SVG images are allowed'));
    }
    cb(null, true);
  }
});

async function saveUploadedImage(file) {
  if (!file) throw new Error('No image file provided');

  if (env.cloudinary.enabled) {
    const base64 = `data:${file.mimetype};base64,${file.buffer.toString('base64')}`;
    const result = await cloudinary.uploader.upload(base64, {
      folder: 'ab-laptops',
      resource_type: 'image'
    });
    return result.secure_url;
  }

  if (env.isProduction) {
    throw new Error('Cloudinary credentials are required for persistent image uploads in production');
  }

  const uploadsDir = path.join(process.cwd(), 'public', 'uploads');
  fs.mkdirSync(uploadsDir, { recursive: true });
  const ext = path.extname(file.originalname) || '.png';
  const safeName = `laptop-${Date.now()}-${Math.round(Math.random() * 1e6)}${ext}`;
  const fullPath = path.join(uploadsDir, safeName);
  fs.writeFileSync(fullPath, file.buffer);
  return `/uploads/${safeName}`;
}

module.exports = {
  upload,
  saveUploadedImage
};
