const express = require('express');
const router = express.Router();
const InternalMark = require('../models/InternalMark');
const Student = require('../models/Student');
const { protect, authorize } = require('../middleware/auth');

// Normalize subjectType to Title Case to prevent case-sensitive mismatches
const normalizeSubjectType = (type) => {
  const t = String(type || 'Theory').trim().toLowerCase();
  return t === 'lab' ? 'Lab' : 'Theory';
};

const groupMarksByStudent = (marks = []) => {
  const grouped = {};

  marks.forEach((mark) => {
    if (!mark.student) return;
    const sid = mark.student._id.toString();

    if (!grouped[sid]) {
      grouped[sid] = {
        _id: sid,
        student: mark.student,
        semester: mark.semester,
        totalSubjects: 0,
        obtainedMarks: 0,
        totalMarks: 0,
        percentage: 0,
        enteredBy: mark.teacher?.name || '—',
        subjects: []
      };
    }

    const subjectTotalMarks = mark.totalMarks ?? (mark.subjectType === 'Lab' ? 25 : 40);

    grouped[sid].subjects.push({
      _id: mark._id,             // ← critical: preserve MongoDB document _id for updates
      subjectName: mark.subjectName,
      subjectType: mark.subjectType,
      marksObtained: mark.marksObtained ?? 0,
      totalMarks: subjectTotalMarks,
      semester: mark.semester,
      remarks: mark.remarks || '',
      teacher: mark.teacher
    });

    grouped[sid].totalSubjects += 1;
    grouped[sid].obtainedMarks += (mark.marksObtained ?? 0);
    grouped[sid].totalMarks += subjectTotalMarks;
    if (mark.teacher?.name) grouped[sid].enteredBy = mark.teacher.name;
  });

  return Object.values(grouped).map((item) => ({
    ...item,
    percentage: item.totalMarks
      ? Number(((item.obtainedMarks / item.totalMarks) * 100).toFixed(1))
      : 0
  }));
};

// ============================================================
// TEACHER ROUTES  →  /api/marks/teacher/*
// ============================================================

router.get('/teacher', protect, authorize('teacher', 'admin'), async (req, res) => {
  try {
    const { studentId, semester, subject, grouped } = req.query;
    const filter = {};
    if (studentId) filter.student = studentId;
    if (semester) filter.semester = Number(semester);
    if (subject) filter.subjectName = { $regex: subject, $options: 'i' };

    const marks = await InternalMark.find(filter)
      .populate('student', 'studentName rollNumber semester email')
      .populate('teacher', 'name email')
      .sort({ createdAt: -1 });

    if (grouped === 'true') return res.json(groupMarksByStudent(marks));
    res.json(marks);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.post('/teacher', protect, authorize('teacher', 'admin'), async (req, res) => {
  try {
    const { studentId, subjectName, marksObtained, semester, remarks } = req.body;
    const subjectType = normalizeSubjectType(req.body.subjectType);

    if (!studentId || !subjectName || marksObtained === undefined || !semester)
      return res.status(400).json({ message: 'studentId, subjectName, marksObtained and semester are required' });

    const marks = Number(marksObtained);
    const maxMarks = subjectType === 'Lab' ? 25 : 40;
    if (isNaN(marks) || marks < 0 || marks > maxMarks)
      return res.status(400).json({ message: `Marks must be between 0 and ${maxMarks}` });

    const student = await Student.findById(studentId);
    if (!student) return res.status(404).json({ message: 'Student not found' });

    const exists = await InternalMark.findOne({
      student: studentId,
      subjectName: subjectName.trim(),
      semester: Number(semester)
    });
    if (exists)
      return res.status(400).json({
        message: `Marks for "${subjectName}" (Semester ${semester}) already exist for this student. Use update instead.`
      });

    const mark = await InternalMark.create({
      student: studentId,
      teacher: req.user._id,
      subjectName: subjectName.trim(),
      subjectType,
      marksObtained: marks,
      totalMarks: subjectType === 'Lab' ? 25 : 40,
      semester: Number(semester),
      remarks: remarks || ''
    });

    const populated = await InternalMark.findById(mark._id)
      .populate('student', 'studentName rollNumber semester email')
      .populate('teacher', 'name email');

    res.status(201).json(populated);
  } catch (err) {
    if (err.code === 11000)
      return res.status(400).json({ message: 'Marks for this subject already exist for this student in this semester.' });
    res.status(500).json({ message: err.message });
  }
});

// CRITICAL FIX: findByIdAndUpdate using req.params.id (the mark document _id)
router.put('/teacher/:id', protect, authorize('teacher', 'admin'), async (req, res) => {
  try {
    const { marksObtained, subjectName, remarks } = req.body;
    const subjectType = req.body.subjectType ? normalizeSubjectType(req.body.subjectType) : undefined;

    const mark = await InternalMark.findById(req.params.id);
    if (!mark) return res.status(404).json({ message: 'Mark entry not found' });

    if (req.user.role === 'teacher' && mark.teacher.toString() !== req.user._id.toString())
      return res.status(403).json({ message: 'Not authorized to edit this entry' });

    if (marksObtained !== undefined) {
      const marksNum = Number(marksObtained);
      const maxMarks = mark.subjectType === 'Lab' ? 25 : 40;
      if (isNaN(marksNum) || marksNum < 0 || marksNum > maxMarks)
        return res.status(400).json({ message: `Marks must be between 0 and ${maxMarks}` });
      mark.marksObtained = marksNum;
    }
    if (subjectName) mark.subjectName = subjectName.trim();
    if (subjectType) {
      mark.subjectType = subjectType;
      mark.totalMarks = subjectType === 'Lab' ? 25 : 40;
    }
    if (remarks !== undefined) mark.remarks = remarks;

    await mark.save();

    const updated = await InternalMark.findById(mark._id)
      .populate('student', 'studentName rollNumber semester email')
      .populate('teacher', 'name email');

    res.json(updated);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.delete('/teacher/:id', protect, authorize('teacher', 'admin'), async (req, res) => {
  try {
    const mark = await InternalMark.findById(req.params.id);
    if (!mark) return res.status(404).json({ message: 'Mark entry not found' });

    if (req.user.role === 'teacher' && mark.teacher.toString() !== req.user._id.toString())
      return res.status(403).json({ message: 'Not authorized to delete this entry' });

    await InternalMark.findByIdAndDelete(req.params.id);
    res.json({ message: 'Mark entry deleted successfully' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ============================================================
// STUDENT ROUTE  →  /api/marks/student
// ============================================================

router.get('/student', protect, authorize('student'), async (req, res) => {
  try {
    if (!req.user.studentProfile)
      return res.status(404).json({ message: 'Student profile not linked. Contact Admin.' });

    const marks = await InternalMark.find({ student: req.user.studentProfile })
      .populate('teacher', 'name')
      .sort({ semester: 1, subjectName: 1 });

    res.json(marks);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ============================================================
// ADMIN ROUTE  →  /api/marks/admin
// ============================================================

router.get('/admin', protect, authorize('admin'), async (req, res) => {
  try {
    const { studentId, semester, subject, teacherId, grouped } = req.query;
    const filter = {};
    if (studentId) filter.student = studentId;
    if (semester) filter.semester = Number(semester);
    if (subject) filter.subjectName = { $regex: subject, $options: 'i' };
    if (teacherId) filter.teacher = teacherId;

    const marks = await InternalMark.find(filter)
      .populate('student', 'studentName rollNumber semester email')
      .populate('teacher', 'name email')
      .sort({ createdAt: -1 });

    if (grouped === 'true') return res.json(groupMarksByStudent(marks));
    res.json(marks);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.get('/admin/stats', protect, authorize('admin'), async (req, res) => {
  try {
    const total = await InternalMark.countDocuments();
    const avgResult = await InternalMark.aggregate([
      { $group: { _id: null, avgMarks: { $avg: '$marksObtained' }, totalEntries: { $sum: 1 } } }
    ]);
    const subjectWise = await InternalMark.aggregate([
      { $group: { _id: '$subjectName', avgMarks: { $avg: '$marksObtained' }, count: { $sum: 1 } } },
      { $sort: { avgMarks: -1 } }
    ]);
    res.json({
      totalEntries: total,
      avgMarks: avgResult[0]?.avgMarks?.toFixed(1) || 0,
      subjectWise
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
