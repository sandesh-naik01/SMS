
const mongoose = require('mongoose');
const User = require('./models/User');

mongoose.connect(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/student_management_system');

async function seedAdmin() {
  try {
    const existing = await User.findOne({ email: 'admin@sms.edu' });

    if (existing) {
      console.log('Admin already exists');
      process.exit();
    }

    const admin = await User.create({
      name: 'Admin',
      email: 'admin@sms.edu',
      password: 'admin123',
      role: 'admin',
      phone: '9876543210',
      isActive: true
    });

    console.log('Admin created successfully');
    console.log('Email: admin@sms.edu');
    console.log('Password: admin123');
    process.exit();
  } catch (err) {
    console.error(err);
    process.exit(1);
  }
}

seedAdmin();
