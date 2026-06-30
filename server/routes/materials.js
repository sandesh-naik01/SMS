const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const Material = require('../models/Material');
const { protect, authorize } = require('../middleware/auth');

// Ensure upload directory exists
const uploadDir = path.join(__dirname, '..', 'uploads', 'materials');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// Multer Config
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, uploadDir);
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    const ext = path.extname(file.originalname);
    cb(null, file.fieldname + '-' + uniqueSuffix + ext);
  }
});

const upload = multer({
  storage: storage,
  limits: { fileSize: 50 * 1024 * 1024 } // 50MB limit
});

// @route   POST /api/materials/upload
// @desc    Upload study material (Teachers and Admins only)
// @access  Private (Teacher/Admin)
router.post(
  '/upload',
  protect,
  authorize('teacher', 'admin'),
  upload.single('file'),
  async (req, res) => {
    try {
      const { title, description, subject, semester, category } = req.body;
      const file = req.file;

      if (!file) {
        return res.status(400).json({ message: 'Please upload a file' });
      }

      if (!title || !subject || !semester || !category) {
        // Delete uploaded file if form validation fails
        fs.unlinkSync(file.path);
        return res.status(400).json({ message: 'Please fill in all required fields' });
      }

      const relativeFileUrl = `/uploads/materials/${file.filename}`;
      const ext = path.extname(file.originalname).substring(1).toLowerCase();

      const material = await Material.create({
        title,
        description,
        subject,
        semester: Number(semester),
        category,
        fileUrl: relativeFileUrl,
        fileName: file.originalname,
        fileType: ext,
        fileSize: file.size,
        uploadedBy: req.user._id,
        uploadedByName: req.user.name
      });

      res.status(201).json(material);
    } catch (err) {
      // If error occurs, clean up file
      if (req.file && fs.existsSync(req.file.path)) {
        try { fs.unlinkSync(req.file.path); } catch(e) {}
      }
      res.status(500).json({ message: err.message });
    }
  }
);

// @route   GET /api/materials
// @desc    Get all materials with filters (All logged in users)
// @access  Private (Admin/Teacher/Student)
router.get('/', protect, async (req, res) => {
  try {
    const { semester, subject, category, search } = req.query;
    let query = {};

    if (semester) {
      query.semester = Number(semester);
    }

    if (category) {
      query.category = category;
    }

    if (subject) {
      query.subject = { $regex: subject, $options: 'i' };
    }

    if (search) {
      query.$or = [
        { title: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
        { subject: { $regex: search, $options: 'i' } },
        { uploadedByName: { $regex: search, $options: 'i' } }
      ];
    }

    // Students should only see study materials for their own semester (optional, but let's allow them to see all or filter by default to their semester)
    // If student, we can optionally default to their semester, but letting them filter is more flexible.
    const materials = await Material.find(query).sort({ createdAt: -1 });
    res.json(materials);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// @route   DELETE /api/materials/:id
// @desc    Delete study material (Admin can delete all, Teacher can only delete their own)
// @access  Private (Teacher/Admin)
router.delete('/:id', protect, authorize('teacher', 'admin'), async (req, res) => {
  try {
    const material = await Material.findById(req.params.id);
    if (!material) {
      return res.status(404).json({ message: 'Material not found' });
    }

    // Access control: Teachers can only delete their own uploads
    if (req.user.role === 'teacher' && material.uploadedBy.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized to delete this material' });
    }

    // Delete file from disk
    const absoluteFilePath = path.join(__dirname, '..', material.fileUrl);
    if (fs.existsSync(absoluteFilePath)) {
      fs.unlinkSync(absoluteFilePath);
    }

    await Material.findByIdAndDelete(req.params.id);
    res.json({ message: 'Study material deleted successfully' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// @route   GET /api/materials/download/:id
// @desc    Download study material file
// @access  Private (Admin/Teacher/Student)
router.get('/download/:id', protect, async (req, res) => {
  try {
    const material = await Material.findById(req.params.id);
    if (!material) {
      return res.status(404).json({ message: 'Material not found' });
    }

    const absoluteFilePath = path.join(__dirname, '..', material.fileUrl);
    if (!fs.existsSync(absoluteFilePath)) {
      return res.status(404).json({ message: 'File not found on server' });
    }

    res.download(absoluteFilePath, material.fileName);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
