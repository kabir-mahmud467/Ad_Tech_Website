const express = require('express');
const router = express.Router();
const {ensureAuth, ensureRole} = require('../utils/middleware');
const User = require('../models/User');
const Course = require('../models/Course');
const Payment = require('../models/Payment');

router.use(ensureAuth);
router.use(ensureRole('student'));

router.get('/dashboard', async (req,res)=>{
  const student = await User.findById(req.user._id);
  const enrolledCourses = await Course.find({students: req.user._id}).populate('teacher');
  const payments = await Payment.find({student: req.user._id}).populate('course promo');
  res.render('student/dashboard',{student, enrolledCourses, payments});
});

router.get('/profile', async (req,res)=>{
  const student = await User.findById(req.user._id);
  res.render('student/profile',{student});
});

router.put('/profile', async (req,res)=>{
  const {phone, address, bio} = req.body;
  await User.findByIdAndUpdate(req.user._id, {phone, address, bio});
  req.flash('success','প্রোফাইল আপডেট হয়েছে');
  res.redirect('/student/profile');
});

module.exports = router;
