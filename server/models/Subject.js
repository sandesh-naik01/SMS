const mongoose = require('mongoose');

const subjectSchema = new mongoose.Schema({
  subjectName:{type:String,required:true,trim:true},
  subjectCode:{type:String,required:true,uppercase:true},
  subjectType:{type:String,enum:['Theory','Lab'],required:true},
  maxMarks:{type:Number,required:true},
  semester:{type:Number,required:true,min:1,max:6}
},{timestamps:true});

module.exports = mongoose.model('Subject',subjectSchema);
