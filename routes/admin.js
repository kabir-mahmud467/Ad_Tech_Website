const express = require('express');
const router = express.Router();
const User = require('../models/User');
const Course = require('../models/Course');
const Payment = require('../models/Payment');
const Contact = require('../models/Contact');
const {ensureAuth, ensureRole} = require('../utils/middleware');
const Setting = require('../models/Setting');
const CSPReport = require('../models/CSPReport');
const Promo = require('../models/Promo');
const bcrypt = require('bcrypt');

router.use(ensureAuth);
router.use(ensureRole('admin'));

// Generate unique user ID
function generateUserId() {
  return 'ADT-' + Date.now() + '-' + Math.random().toString(36).substr(2, 9).toUpperCase();
}

router.get('/', async (req,res)=>{
  const users = await User.find();
  const courses = await Course.find().populate('teacher');
  const payments = await Payment.find().populate('student course');
  const teachers = await User.find({role:'teacher'});
  const students = await User.find({role:'student'});
  const promos = await Promo.find();
  res.render('admin/index',{users,courses,payments,teachers,students,promos});
});

// User Management
router.get('/users', async (req,res)=>{
  const users = await User.find().select('-password').sort({createdAt:-1});
  res.render('admin/users',{users});
});

router.get('/users/:id/edit', async (req,res)=>{
  const user = await User.findById(req.params.id);
  if(!user) return res.redirect('/admin/users');
  res.render('admin/user_form',{user});
});

router.post('/users/:id', async (req,res)=>{
  try{
    const {name,email,phone,address,role,approved} = req.body;
    await User.findByIdAndUpdate(req.params.id, {name,email,phone,address,role,approved:approved==='true'});
    req.flash('success','ইউজার সফলভাবে আপডেট হয়েছে');
    res.redirect('/admin/users');
  }catch(e){
    console.error(e);
    req.flash('error','ইউজার আপডেট করা যায়নি');
    res.redirect('/admin/users');
  }
});

router.post('/users/:id/delete', async (req,res)=>{
  try{
    await User.findByIdAndDelete(req.params.id);
    req.flash('success','ইউজার মুছে ফেলা হয়েছে');
    res.redirect('/admin/users');
  }catch(e){
    req.flash('error','ইউজার মুছে ফেলা যায়নি');
    res.redirect('/admin/users');
  }
});

// Teacher Management
router.get('/teachers/new', (req,res)=>res.render('admin/teacher_form',{teacher:{}}));

router.post('/teachers', async (req,res)=>{
  try{
    const {name,email,password} = req.body;
    const existing = await User.findOne({email});
    if(existing){ 
      req.flash('error','এই ইমেইল দিয়ে আগেই অ্যাকাউন্ট আছে'); 
      return res.redirect('/admin/teachers/new'); 
    }
    const hash = await bcrypt.hash(password||'Teacher@123', 10);
    const teacher = new User({name,email,password:hash,role:'teacher',approved:true});
    await teacher.save();
    req.flash('success','ইন্সট্রাক্টর সফলভাবে যোগ হয়েছে');
    res.redirect('/admin/users');
  }catch(e){
    console.error(e);
    req.flash('error','ইন্সট্রাক্টর যোগ করা যায়নি');
    res.redirect('/admin/teachers/new');
  }
});

router.post('/payment/approve/:paymentId', async (req,res)=>{
  try{
    const p = await Payment.findById(req.params.paymentId);
    if(!p) return res.redirect('/admin');
    p.approved = true; 
    await p.save();
    
    // Increment promo usedCount if promo was used
    if(p.promo) {
      await Promo.findByIdAndUpdate(p.promo, {$inc: {usedCount: 1}});
    }
    
    // Generate unique user ID for student on payment approval
    const student = await User.findById(p.student);
    if(student && !student.userId) {
      student.userId = generateUserId();
      await student.save();
    }
    
    const course = await Course.findById(p.course);
    if(course && !course.students.includes(p.student)) {
      course.students.push(p.student);
      await course.save();
    }
    req.flash('success','পেমেন্ট অনুমোদিত হয়েছে। শিক্ষার্থী আইডি: ' + (student.userId));
    res.redirect('/admin');
  }catch(e){
    console.error(e);
    req.flash('error','পেমেন্ট অনুমোদন করা যায়নি');
    res.redirect('/admin');
  }
});

// Promo Code Management
router.get('/promos', async (req,res)=>{
  const promos = await Promo.find().sort({createdAt:-1});
  res.render('admin/promos',{promos});
});

router.get('/promos/new', (req,res)=>res.render('admin/promo_form',{promo:{}}));

router.get('/promos/:id/edit', async (req,res)=>{
  const promo = await Promo.findById(req.params.id);
  if(!promo) return res.redirect('/admin/promos');
  res.render('admin/promo_form',{promo});
});

router.post('/promos', async (req,res)=>{
  try{
    const {code,discount,maxUses,active,expiresAt} = req.body;
    const promo = new Promo({code:code.toUpperCase(),discount,maxUses:maxUses||1000,active:active==='true',expiresAt:expiresAt||null});
    await promo.save();
    req.flash('success','প্রোমো কোড তৈরি হয়েছে: ' + code);
    res.redirect('/admin/promos');
  }catch(e){
    console.error(e);
    req.flash('error','প্রোমো তৈরি করা যায়নি: ' + e.message);
    res.redirect('/admin/promos/new');
  }
});

router.post('/promos/:id', async (req,res)=>{
  try{
    const {code,discount,maxUses,active,expiresAt} = req.body;
    await Promo.findByIdAndUpdate(req.params.id, {code:code.toUpperCase(),discount,maxUses,active:active==='true',expiresAt:expiresAt||null});
    req.flash('success','প্রোমো আপডেট হয়েছে');
    res.redirect('/admin/promos');
  }catch(e){
    console.error(e);
    req.flash('error','প্রোমো আপডেট করা যায়নি');
    res.redirect('/admin/promos');
  }
});

router.post('/promos/:id/delete', async (req,res)=>{
  try{
    await Promo.findByIdAndDelete(req.params.id);
    req.flash('success','প্রোমো মুছে ফেলা হয়েছে');
    res.redirect('/admin/promos');
  }catch(e){
    req.flash('error','প্রোমো মুছে ফেলা যায়নি');
    res.redirect('/admin/promos');
  }
});

// Settings: manage BKASH number and other simple keys
router.get('/settings', async (req,res)=>{
  const bk = await Setting.findOne({key:'bkash_number'});
  res.render('admin/settings',{bkash: bk ? bk.value : (process.env.BKASH_NUMBER||'')});
});

router.post('/settings', async (req,res)=>{
  const {bkash_number} = req.body;
  let s = await Setting.findOne({key:'bkash_number'});
  if(!s){ s = new Setting({key:'bkash_number', value: bkash_number}); } else { s.value = bkash_number; }
  await s.save();
  req.flash('success','সেটিংস আপডেট হয়েছে');
  res.redirect('/admin/settings');
});

router.get('/csp-reports', async (req,res)=>{
  const reports = await CSPReport.find().sort({createdAt:-1}).limit(200);
  res.render('admin/csp_reports',{reports});
});

router.get('/csp-reports/:id', async (req,res)=>{
  const r = await CSPReport.findById(req.params.id);
  if(!r) return res.redirect('/admin/csp-reports');
  res.render('admin/csp_report',{report:r});
});

module.exports = router;
