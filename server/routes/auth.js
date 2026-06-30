const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { protect } = require('../middleware/auth');

// Generate JWT token
const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET || 'secret_key', {
    expiresIn: process.env.JWT_EXPIRE || '7d'
  });
};

// @route POST /api/auth/login
// @desc  Login for all roles
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const loginId = email?.toLowerCase().trim();
    if (!email || !password)
      return res.status(400).json({ message: 'Please provide email and password' });

    const user = await User.findOne({ email: loginId }).populate('studentProfile');
    if (!user)
      return res.status(401).json({ message: 'User not found' });

    if (!user.isActive)
      return res.status(401).json({ message: 'Account is deactivated. Contact Admin.' });

    const isMatch = await user.matchPassword(password);
    if (!isMatch)
      return res.status(401).json({ message: 'Password incorrect' });

    res.json({
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      phone: user.phone,
      studentProfile: user.studentProfile,
      token: generateToken(user._id)
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// @route GET /api/auth/me
// @desc  Get current logged in user
router.get('/me', protect, async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select('-password').populate('studentProfile');
    res.json(user);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// @route PUT /api/auth/change-password
// @desc  Change password for any logged-in user (admin, teacher, student)
router.put('/change-password', protect, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword)
      return res.status(400).json({ message: 'Please provide current and new password' });

    if (newPassword.length < 6)
      return res.status(400).json({ message: 'New password must be at least 6 characters' });

    // Fetch full user with password field
    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ message: 'User not found' });

    const isMatch = await user.matchPassword(currentPassword);
    if (!isMatch)
      return res.status(401).json({ message: 'Current password is incorrect' });

    user.password = newPassword;
    await user.save(); // pre-save hook will hash automatically

    res.json({ message: 'Password changed successfully' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// @route PUT /api/auth/change-email
// @desc  Change email for any logged-in user (admin, teacher, student)
router.put('/change-email', protect, async (req, res) => {
  try {
    const { newEmail, password } = req.body;

    if (!newEmail || !password)
      return res.status(400).json({ message: 'Please provide new email and current password' });

    // Basic email format validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(newEmail))
      return res.status(400).json({ message: 'Please provide a valid email address' });

    // Fetch full user (with password) for verification
    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ message: 'User not found' });

    // Verify password before allowing email change
    const isMatch = await user.matchPassword(password);
    if (!isMatch)
      return res.status(401).json({ message: 'Password is incorrect' });

    // Check new email is not same as current
    if (user.email === newEmail.toLowerCase().trim())
      return res.status(400).json({ message: 'New email is the same as current email' });

    // Check no other user already has this email
    const emailTaken = await User.findOne({ email: newEmail.toLowerCase().trim(), _id: { $ne: user._id } });
    if (emailTaken)
      return res.status(400).json({ message: 'Email address is already in use by another account' });

    user.email = newEmail.toLowerCase().trim();
    await user.save();

    res.json({ message: 'Email updated successfully', email: user.email });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
