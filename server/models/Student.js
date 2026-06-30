const mongoose = require('mongoose');

const studentSchema = new mongoose.Schema({
  studentName: {
    type: String,
    required: [true, 'Student name is required'],
    trim: true
  },
  rollNumber: {
    type: String,
    required: [true, 'Roll number is required'],
    unique: true,
    trim: true
  },
  email: {
    type: String,
    required: [true, 'Email is required'],
    unique: true,
    lowercase: true,
    trim: true,
    match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Please enter a valid email address']
  },
  phone: {
    type: String,
    required: [true, 'Phone number is required'],
    trim: true,
    match: [/^\d{10}$/, 'Phone number must contain exactly 10 digits']
  },
  semester: {
    type: Number,
    required: true,
    min: 1,
    max: 6
  },
  section: {
    type: String,
    trim: true
  },
  result: {
    type: String,
    enum: ['Pass', 'Fail', 'Pending', 'Distinction'],
    default: 'Pending'
  },
  internalMarks: {
    type: Number,
    min: 0,
    max: 100,
    default: 0
  },
  attendance: {
    type: Number,
    min: 0,
    max: 100,
    default: 0
  },
  address: {
    type: String,
    trim: true
  },
  dateOfBirth: {
    type: Date
  },
  gender: {
    type: String,
    enum: ['Male', 'Female', 'Other']
  },
  // Reference to user account
  userAccount: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }
}, { timestamps: true });

module.exports = mongoose.model('Student', studentSchema);
