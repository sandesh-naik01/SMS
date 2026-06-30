const mongoose = require('mongoose');
const path = require('path');
require('dotenv').config();

const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/student_management_system';

async function check() {
  try {
    await mongoose.connect(MONGO_URI);
    console.log('Connected to MongoDB at', MONGO_URI);

    const User = require('./models/User');
    const Student = require('./models/Student');
    const InternalMark = require('./models/InternalMark');

    const users = await User.find();
    console.log('=== USERS ===');
    console.log(users.map(u => ({ id: u._id, name: u.name, email: u.email, role: u.role })));

    const students = await Student.find();
    console.log('=== STUDENTS ===');
    console.log(students.map(s => ({ id: s._id, studentName: s.studentName, rollNumber: s.rollNumber, semester: s.semester })));

    const marks = await InternalMark.find();
    console.log('=== INTERNAL MARKS ===');
    console.log(marks.map(m => ({
      id: m._id,
      student: m.student,
      teacher: m.teacher,
      subjectName: m.subjectName,
      marksObtained: m.marksObtained,
      semester: m.semester
    })));

    await mongoose.disconnect();
  } catch (err) {
    console.error('Error:', err);
  }
}

check();
