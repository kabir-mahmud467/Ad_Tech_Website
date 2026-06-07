const express = require('express');
const router = express.Router();
const passport = require('passport');
const bcrypt = require('bcrypt');
const { body, validationResult } = require('express-validator');
const rateLimit = require('express-rate-limit');

const authLimiter = rateLimit({ windowMs: 15*60*1000, max: 20 });
const User = require('../models/User');

// student signup only - teachers added by admin
router.get('/signup', (req,res)=>res.render('auth/signup'));
router.post('/signup', authLimiter,
  body('name').trim().isLength({min:1}),
  body('email').isEmail().normalizeEmail(),
  body('password').isLength({min:6}),
  async (req,res)=>{
    const errors = validationResult(req);
    if(!errors.isEmpty()){ req.flash('error','রেজিস্ট্রেশন তথ্য সঠিক নয়'); return res.redirect('/auth/signup'); }
    try{
      const {name,email,password} = req.body;
      const existing = await User.findOne({email});
      if(existing){ req.flash('error','এই ইমেইল দিয়ে আগেই অ্যাকাউন্ট আছে'); return res.redirect('/auth/signup'); }
      const hash = await bcrypt.hash(password, 10);
      const user = new User({name,email, password:hash, role:'student', approved:true});
      await user.save();
      req.flash('success','অ্যাকাউন্ট তৈরি হয়েছে। এখন সাইন ইন করুন।');
      res.redirect('/auth/signin');
    }catch(e){
      console.error(e);
      req.flash('error','অ্যাকাউন্ট তৈরি করা যায়নি');
      res.redirect('/auth/signup');
    }
  }
);

router.get('/signin', (req,res)=>res.render('auth/signin'));
router.post('/signin', authLimiter, passport.authenticate('local', {failureRedirect:'/auth/signin', failureFlash:true}), (req,res)=>{
  if(!req.user.approved){ req.logout(()=>{}); req.flash('error','অ্যাকাউন্ট এখনও অ্যাডমিন অনুমোদন করেনি'); return res.redirect('/auth/signin'); }
  res.redirect('/');
});

router.get('/signout', (req,res)=>{ req.logout(()=>{}); res.redirect('/'); });

module.exports = router;
