const express = require('express');
const router = express.Router();
const User = require('../models/User');
const Student = require('../models/Student');
const { protect, authorize } = require('../middleware/auth');

// All admin routes protected
router.use(protect);
router.use(authorize('admin', 'teacher'));

// ============ TEACHER MANAGEMENT ============

// @route GET /api/admin/teachers
router.get('/teachers', async (req, res) => {
  try {
    const teachers = await User.find({ role: 'teacher' }).select('-password').sort('-createdAt');
    res.json(teachers);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// @route POST /api/admin/teachers
router.post('/teachers', async (req, res) => {
  try {
    const { name, email, password, phone } = req.body;
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!name || !email || !phone) return res.status(400).json({ message: 'All required fields must be provided' });
    if (!emailRegex.test(email)) return res.status(400).json({ message: 'Please enter a valid email address' });
    if (!/^\d{10}$/.test(phone)) return res.status(400).json({ message: 'Phone number must contain exactly 10 digits' });
    const finalPassword = password && password.trim().length >= 6 ? password.trim() : 'teacher123';
    const exists = await User.findOne({ email });
    if (exists) return res.status(400).json({ message: 'Email already registered' });

    const teacher = await User.create({ name, email, password: finalPassword, phone, role: 'teacher' });
    res.status(201).json({
      _id: teacher._id,
      name: teacher.name,
      email: teacher.email,
      phone: teacher.phone,
      role: teacher.role,
      isActive: teacher.isActive,
      defaultPassword: finalPassword
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// @route PUT /api/admin/teachers/:id
router.put('/teachers/:id', async (req, res) => {
  try {
    const { name, email, phone, isActive, password } = req.body;
    const teacher = await User.findOne({ _id: req.params.id, role: 'teacher' });
    if (!teacher) return res.status(404).json({ message: 'Teacher not found' });

    teacher.name = name || teacher.name;
    teacher.email = email || teacher.email;
    teacher.phone = phone || teacher.phone;
    if (isActive !== undefined) teacher.isActive = isActive;
    if (password && password.trim().length >= 6) teacher.password = password.trim();

    await teacher.save();
    res.json({ message: 'Teacher updated successfully' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// @route DELETE /api/admin/teachers/:id
router.delete('/teachers/:id', async (req, res) => {
  try {
    const teacher = await User.findOneAndDelete({ _id: req.params.id, role: 'teacher' });
    if (!teacher) return res.status(404).json({ message: 'Teacher not found' });
    res.json({ message: 'Teacher deleted successfully' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ============ STUDENT MANAGEMENT ============

// @route GET /api/admin/students
router.get('/students', async (req, res) => {
  try {
    const students = await Student.find().populate('createdBy', 'name role').sort('-createdAt');
    res.json(students);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// @route POST /api/admin/students
router.post('/students', async (req, res) => {
  try {
    const { studentName, rollNumber, email, phone, semester, section,
            result, internalMarks, attendance, address, dateOfBirth, gender,
            createLogin, password } = req.body;

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!studentName || !rollNumber || !email || !phone) return res.status(400).json({ message: 'Missing required fields' });
    if (!emailRegex.test(email)) return res.status(400).json({ message: 'Please enter a valid email address' });
    if (!/^\d{10}$/.test(phone)) return res.status(400).json({ message: 'Phone number must contain exactly 10 digits' });

    const existingStudent = await Student.findOne({ $or: [{ rollNumber }, { email }] });
    if (existingStudent) return res.status(400).json({ message: 'Roll number or email already exists' });

    const student = await Student.create({
      studentName, rollNumber, email, phone, semester, section,
      result, internalMarks, attendance, address, dateOfBirth, gender,
      createdBy: req.user._id
    });

    // Automatically create login account for the student
    const finalPassword = password && password.trim().length >= 6
      ? password.trim()
      : rollNumber;

    if (createLogin !== false) {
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
    }

    res.status(201).json({
      ...student.toObject(),
      defaultPassword: finalPassword
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// @route PUT /api/admin/students/:id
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

// @route DELETE /api/admin/students/:id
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

// @route GET /api/admin/dashboard - stats
router.get('/dashboard', async (req, res) => {
  try {
    const totalStudents = await Student.countDocuments();
    const totalTeachers = await User.countDocuments({ role: 'teacher' });
    const passCount = await Student.countDocuments({ result: 'Pass' });
    const failCount = await Student.countDocuments({ result: 'Fail' });
    const distinctionCount = await Student.countDocuments({ result: 'Distinction' });
    const semesterBreakdown = await Student.aggregate([
      { $group: { _id: '$semester', count: { $sum: 1 } } },
      { $sort: { _id: 1 } }
    ]);
    res.json({ totalStudents, totalTeachers, passCount, failCount, distinctionCount, semesterBreakdown });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
