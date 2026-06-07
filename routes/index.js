const express = require('express');
const router = express.Router();
const Course = require('../models/Course');
const Contact = require('../models/Contact');
const {body, validationResult} = require('express-validator');
const rateLimit = require('express-rate-limit');

router.get('/', async (req,res)=>{
  const demos = await Course.find({available:true}).limit(6).populate('teacher');
  res.render('index',{demos});
});

router.get('/about', (req,res)=>{
  res.render('about');
});

router.get('/contact', (req,res)=>{
  res.render('contact');
});

const contactLimiter = rateLimit({ windowMs: 10*60*1000, max: 10 });

router.post('/contact', contactLimiter,
  body('name').trim().isLength({min:1}),
  body('email').isEmail().normalizeEmail(),
  body('message').trim().isLength({min:5}),
  async (req,res)=>{
    const errors = validationResult(req);
    if(!errors.isEmpty()){ req.flash('error','ফর্মের তথ্য ঠিকভাবে পূরণ করুন'); return res.redirect('/contact'); }
    const {name,email,message} = req.body;
    const c = new Contact({name,email,message});
    await c.save();
    // redirect to mailto so user's mail client can be used
    const adminEmail = process.env.ADMIN_EMAIL || 'mail@example.com';
    const subject = encodeURIComponent(`AdTech যোগাযোগ: ${name}`);
    const bodyText = encodeURIComponent(`${message}\n\nFrom: ${name} <${email}>`);
    req.flash('success','আপনার বার্তা সংরক্ষিত হয়েছে। মেইল ক্লায়েন্ট খুলছে...');
    return res.redirect(`mailto:${adminEmail}?subject=${subject}&body=${bodyText}`);
  }
);

module.exports = router;
