const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const multer = require('multer');

const LOGO_DIR = path.join(__dirname, '..', 'uploads', 'logos');
const MAX_LOGO_BYTES = 2 * 1024 * 1024; // 2 MB

// SVG is intentionally not allowed (it can carry scripts).
const EXTENSIONS = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
};

const validationError = (message) => {
  const error = new Error(message);
  error.isUploadValidation = true;
  return error;
};

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    fs.mkdirSync(LOGO_DIR, { recursive: true });
    cb(null, LOGO_DIR);
  },
  // Server-generated name: the client-supplied filename is never used.
  filename: (req, file, cb) => {
    const suffix = crypto.randomBytes(6).toString('hex');
    cb(null, `logo-${Date.now()}-${suffix}${EXTENSIONS[file.mimetype]}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: MAX_LOGO_BYTES, files: 1 },
  fileFilter: (req, file, cb) => {
    if (!EXTENSIONS[file.mimetype]) {
      return cb(validationError('Logo must be a JPG, PNG or WEBP image'));
    }
    cb(null, true);
  },
});

// The declared MIME type comes from the client, so also check the real file header.
const hasImageSignature = (filePath) => {
  try {
    const fd = fs.openSync(filePath, 'r');
    const buf = Buffer.alloc(12);
    fs.readSync(fd, buf, 0, 12, 0);
    fs.closeSync(fd);

    const jpeg = buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
    const png = buf
      .subarray(0, 8)
      .equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
    const webp =
      buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buf.subarray(8, 12).toString('ascii') === 'WEBP';

    return jpeg || png || webp;
  } catch {
    return false;
  }
};

// Optional single file in the multipart field "logo". Plain JSON requests pass
// straight through untouched (multer ignores non-multipart bodies).
const uploadLogo = (req, res, next) => {
  upload.single('logo')(req, res, (err) => {
    if (err) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        res.status(400);
        return next(new Error('Logo must be 2 MB or smaller'));
      }
      if (err.code === 'LIMIT_UNEXPECTED_FILE') {
        res.status(400);
        return next(new Error('Upload the image in a single field named "logo"'));
      }
      if (err.isUploadValidation) {
        res.status(400);
        return next(err);
      }
      return next(err);
    }

    if (req.file) {
      if (!hasImageSignature(req.file.path)) {
        fs.unlink(req.file.path, () => {});
        res.status(400);
        return next(new Error('Uploaded file is not a valid image'));
      }

      // If the request later fails (validation, duplicate email...), drop the orphan file.
      const savedPath = req.file.path;
      res.on('finish', () => {
        if (res.statusCode >= 400) fs.unlink(savedPath, () => {});
      });
    }

    next();
  });
};

// Absolute URL so a frontend on another origin can use it directly as <img src>.
// Set SERVER_URL in production if the API sits behind a proxy / different public host.
const buildLogoUrl = (req) => {
  const base = (
    process.env.SERVER_URL || `${req.protocol}://${req.get('host')}`
  ).replace(/\/$/, '');
  return `${base}/uploads/logos/${req.file.filename}`;
};

module.exports = { uploadLogo, buildLogoUrl, hasImageSignature, LOGO_DIR };
