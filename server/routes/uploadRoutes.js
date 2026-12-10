const express = require('express');
const multer = require('multer');
const path = require('path');
const { protect } = require('../middlewares/authMiddleware');

const router = express.Router();

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, path.join(__dirname, '../uploads'));
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `${file.fieldname}-${uniqueSuffix}${ext}`);
  },
});

const allowedExt = /jpeg|jpg|png|webp|gif|pdf|txt|md/;

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB max
  fileFilter: (req, file, cb) => {
    const extValid = allowedExt.test(path.extname(file.originalname).toLowerCase());
    if (extValid) return cb(null, true);
    cb(new Error('Only images (jpg, png, webp, gif) and docs (pdf, txt, md) are allowed'));
  },
});

// @desc    Upload an image or attachment
// @route   POST /api/upload
router.post('/', protect, (req, res) => {
  upload.single('file')(req, res, (err) => {
    if (err) {
      return res.status(400).json({ message: err.message });
    }
    if (!req.file) {
      return res.status(400).json({ message: 'Please select a file to upload' });
    }

    res.status(201).json({
      success: true,
      file: {
        name: req.file.originalname,
        url: `/uploads/${req.file.filename}`,
        mimetype: req.file.mimetype,
      },
    });
  });
});

module.exports = router;