const express = require('express');
const router = express.Router();
const {ensureAuth, ensureRole} = require('../utils/middleware');
const Course = require('../models/Course');
const sanitizeHtml = require('sanitize-html');

router.use(ensureAuth);
router.use(ensureRole('teacher'));

router.get('/courses', async (req,res)=>{
  const courses = await Course.find({teacher: req.user._id});
  res.render('teacher/courses',{courses});
});

router.get('/courses/new', (req,res)=>{
  res.render('teacher/form',{course:{}});
});

router.post('/courses', async (req,res)=>{
  const {title,description,price,videoUrl,available} = req.body;
  const course = new Course({title, description: sanitizeHtml(description), price: parseFloat(price)||0, videoUrl, available: available=='on', teacher: req.user._id});
  await course.save();
  req.flash('success','কোর্স তৈরি হয়েছে');
  res.redirect('/teacher/courses');
});

router.get('/courses/:id/edit', async (req,res)=>{
  const course = await Course.findById(req.params.id);
  if(!course || !course.teacher.equals(req.user._id)) return res.redirect('/teacher/courses');
  res.render('teacher/form',{course});
});

router.put('/courses/:id', async (req,res)=>{
  const course = await Course.findById(req.params.id);
  if(!course || !course.teacher.equals(req.user._id)) return res.redirect('/teacher/courses');
  const {title,description,videoUrl,available} = req.body;
  course.title = title; 
  course.description = sanitizeHtml(description); 
  course.videoUrl = videoUrl; 
  course.available = available=='on';
  // Price cannot be edited by teacher
  await course.save();
  req.flash('success','কোর্স আপডেট হয়েছে');
  res.redirect('/teacher/courses');
});

module.exports = router;
