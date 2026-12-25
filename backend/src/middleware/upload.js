const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const multer = require('multer');

const UPLOAD_DIR = path.join(__dirname, '..', '..', 'uploads');
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, UPLOAD_DIR);
  },
  filename: (_req, _file, cb) => {
    const suffix = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}`;
    cb(null, `cv-${suffix}.pdf`);
  }
});

function fileFilter(_req, file, cb) {
  const ext = path.extname(file.originalname || '').toLowerCase();
  const isPdfMime = file.mimetype === 'application/pdf' || file.mimetype === 'application/x-pdf';
  if (ext !== '.pdf' || !isPdfMime) {
    const err = new Error('Chỉ chấp nhận file CV định dạng PDF (.pdf)');
    err.status = 400;
    return cb(err, false);
  }
  return cb(null, true);
}

const uploadCv = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024 // 5MB
  }
});

function removeFileQuietly(filePath) {
  if (!filePath) return;
  fs.unlink(filePath, () => {});
}

function isPdfSignature(filePath) {
  try {
    const fd = fs.openSync(filePath, 'r');
    const buffer = Buffer.alloc(5);
    const bytesRead = fs.readSync(fd, buffer, 0, 5, 0);
    fs.closeSync(fd);
    return bytesRead >= 4 && buffer.toString('ascii', 0, 4) === '%PDF';
  } catch {
    return false;
  }
}

module.exports = {
  UPLOAD_DIR,
  uploadCv,
  removeFileQuietly,
  isPdfSignature
};
