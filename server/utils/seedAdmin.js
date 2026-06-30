const User = require('../models/User');

const seedAdmin = async () => {
  try {
    const adminExists = await User.findOne({ role: 'admin' });
    if (!adminExists) {
      await User.create({
        name: 'Super Admin',
        email: 'admin@sms.edu',
        password: 'admin123',
        role: 'admin',
        phone: '9000000000'
      });
      console.log('✅ Default Admin created: admin@sms.edu / admin123');
    }
  } catch (err) {
    console.error('Seed admin error:', err.message);
  }
};

module.exports = seedAdmin;
