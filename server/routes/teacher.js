const express = require('express');
const router = express.Router();
const Student = require('../models/Student');
const User = require('../models/User');
const { protect, authorize } = require('../middleware/auth');

router.use(protect);
router.use(authorize('teacher'));

// @route GET /api/teacher/students
router.get('/students', async (req, res) => {
  try {
    const { semester, search } = req.query;
    let query = {};
    if (semester) query.semester = semester;
    if (search) {
      query.$or = [
        { studentName: { $regex: search, $options: 'i' } },
        { rollNumber: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } }
      ];
    }
    const students = await Student.find(query).sort('rollNumber');
    res.json(students);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// @route GET /api/teacher/students/:id
router.get('/students/:id', async (req, res) => {
  try {
    const student = await Student.findById(req.params.id);
    if (!student) return res.status(404).json({ message: 'Student not found' });
    res.json(student);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// @route POST /api/teacher/students
router.post('/students', async (req, res) => {
  try {
    const { studentName, rollNumber, email, phone, semester, section,
            result, internalMarks, attendance, address, dateOfBirth, gender,
            createLogin, password } = req.body;

    const existingStudent = await Student.findOne({ $or: [{ rollNumber }, { email }] });
    if (existingStudent) return res.status(400).json({ message: 'Roll number or email already exists' });

    const student = await Student.create({
      studentName, rollNumber, email, phone, semester, section,
      result, internalMarks, attendance, address, dateOfBirth, gender,
      createdBy: req.user._id
    });

    // Always auto-create a login account for the student
    const finalPassword = password && password.trim().length >= 6
      ? password.trim()
      : rollNumber;

    const userExists = await User.findOne({ email });
    if (!userExists) {
      const userAccount = await User.create({
        name: studentName,
        email,
        password: finalPassword,
        phone,
        role: 'student',
        studentProfile: student._id
      });

      student.userAccount = userAccount._id;
      await student.save();
    }

    res.status(201).json({
      ...student.toObject(),
      defaultPassword: finalPassword
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// @route PUT /api/teacher/students/:id
router.put('/students/:id', async (req, res) => {
  try {
    const student = await Student.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );
    if (!student) return res.status(404).json({ message: 'Student not found' });
    res.json(student);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// @route DELETE /api/teacher/students/:id
router.delete('/students/:id', async (req, res) => {
  try {
    const student = await Student.findByIdAndDelete(req.params.id);
    if (!student) return res.status(404).json({ message: 'Student not found' });
    // Also delete linked user account if exists
    if (student.userAccount) {
      await User.findByIdAndDelete(student.userAccount);
    }
    res.json({ message: 'Student deleted successfully' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// @route GET /api/teacher/dashboard
router.get('/dashboard', async (req, res) => {
  try {
    const totalStudents = await Student.countDocuments();
    const semesterBreakdown = await Student.aggregate([
      { $group: { _id: '$semester', count: { $sum: 1 } } },
      { $sort: { _id: 1 } }
    ]);
    const avgAttendance = await Student.aggregate([
      { $group: { _id: null, avg: { $avg: '$attendance' } } }
    ]);
    res.json({
      totalStudents,
      semesterBreakdown,
      avgAttendance: avgAttendance[0]?.avg?.toFixed(1) || 0
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
