const mongoose = require('mongoose');

const internalMarkSchema = new mongoose.Schema({
  student: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Student',
    required: [true, 'Student is required']
  },
  teacher: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Teacher is required']
  },
  subjectName: {
    type: String,
    required: [true, 'Subject name is required'],
    trim: true
  },
  marksObtained: {
    type: Number,
    required: [true, 'Marks obtained is required'],
    min: [0, 'Marks cannot be negative'],
    max: [100, 'Invalid marks']
  },
  subjectType: {
    type: String,
    enum: ['Theory','Lab'],
    default: 'Theory'
  },
  totalMarks: {
    type: Number,
    default: 40
  },
  semester: {
    type: Number,
    required: [true, 'Semester is required'],
    min: 1,
    max: 6
  },
  remarks: {
    type: String,
    trim: true,
    maxlength: 200
  }
}, { timestamps: true });

// Prevent duplicate subject entry for same student in same semester
internalMarkSchema.index({ student: 1, subjectName: 1, semester: 1 }, { unique: true });

// Ensure totalMarks is always consistent with subjectType
internalMarkSchema.pre('save', function (next) {
  this.totalMarks = this.subjectType === 'Lab' ? 25 : 40;
  next();
});

module.exports = mongoose.model('InternalMark', internalMarkSchema);
