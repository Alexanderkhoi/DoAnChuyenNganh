import multer from 'multer';

const ALLOWED_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

export const uploadImage = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter(_req, file, cb) {
    if (!ALLOWED_TYPES.has(file.mimetype)) {
      return cb(new Error('Chỉ hỗ trợ ảnh định dạng JPG, PNG hoặc WebP (tối đa 5MB).'));
    }
    return cb(null, true);
  },
});
