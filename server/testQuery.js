const mongoose = require('mongoose');
const path = require('path');
require('dotenv').config();

const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/student_management_system';

async function test() {
  try {
    await mongoose.connect(MONGO_URI);
    console.log('Connected to MongoDB at', MONGO_URI);

    const User = require('./models/User');
    const Student = require('./models/Student');
    const InternalMark = require('./models/InternalMark');

    // Let's get rakshita teacher user
    const teacher = await User.findOne({ email: 'rakshita@gmail.com' });
    console.log('Using teacher:', teacher.name, teacher._id);

    // Let's query as the teacher
    const filter = {};
    const marks = await InternalMark.find(filter)
      .populate('student', 'studentName rollNumber semester email')
      .populate('teacher', 'name email')
      .sort({ createdAt: -1 });

    console.log('Fetched raw marks count:', marks.length);

    // Grouping function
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
          _id: mark._id,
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

    const grouped = groupMarksByStudent(marks);
    console.log('Grouped marks length:', grouped.length);
    console.log('Grouped marks sample:', JSON.stringify(grouped, null, 2));

    await mongoose.disconnect();
  } catch (err) {
    console.error('Error:', err);
  }
}

test();
