const express = require('express');
const router = express.Router();
const Subject = require('../models/Subject');
const { protect, authorize } = require('../middleware/auth');

router.get('/', protect, async(req,res)=>{
 const subjects = await Subject.find().sort({semester:1});
 res.json(subjects);
});

router.post('/', protect, authorize('admin','teacher'), async(req,res)=>{
 const {subjectName,subjectCode,subjectType,semester} = req.body;
 const maxMarks = subjectType === 'Lab' ? 25 : 40;
 const subject = await Subject.create({subjectName,subjectCode,subjectType,maxMarks,semester});
 res.status(201).json(subject);
});

module.exports = router;
