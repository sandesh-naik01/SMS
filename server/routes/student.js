const express = require('express');
const router = express.Router();
const Student = require('../models/Student');
const User = require('../models/User');
const { protect, authorize } = require('../middleware/auth');

router.use(protect);
router.use(authorize('student'));

// @route GET /api/student/profile
// @desc  Students can only view their own profile
router.get('/profile', async (req, res) => {
  try {
    // If user does not have an explicit studentProfile reference, try to auto-link
    // by looking up a Student document using the user's email. This helps when
    // student records were created separately and the user account wasn't linked.
    let student = null;
    if (req.user.studentProfile) {
      student = await Student.findById(req.user.studentProfile);
      if (!student) {
        return res.status(404).json({ message: 'Student profile not found' });
      }
      return res.json(student);
    }

    // Attempt to find a student by email and link it to the user account
    student = await Student.findOne({ email: req.user.email });
    if (student) {
      try {
        // persist link on user for future fast lookup
        await User.findByIdAndUpdate(req.user._id, { studentProfile: student._id });
      } catch (e) {
        // non-fatal: continue even if update fails
        console.error('Failed to auto-link student profile for user', req.user._id, e.message);
      }
      return res.json(student);
    }

    return res.status(404).json({ message: 'Student profile not linked. Contact Admin.' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
