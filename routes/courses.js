const express = require('express');
const router = express.Router();
const Course = require('../models/Course');
const Payment = require('../models/Payment');
const Promo = require('../models/Promo');
const {ensureAuth, ensureRole} = require('../utils/middleware');
const { body, validationResult } = require('express-validator');
const Setting = require('../models/Setting');
const rateLimit = require('express-rate-limit');

const buyLimiter = rateLimit({ windowMs: 30*60*1000, max: 6 });

router.get('/', async (req,res)=>{
  const courses = await Course.find({available:true}).populate('teacher');
  res.render('courses/index',{courses});
});

router.get('/:id', async (req,res)=>{
  const course = await Course.findById(req.params.id).populate('teacher');
  res.render('courses/show',{course});
});

router.get('/:id/confirm', ensureAuth, ensureRole('student'), async (req,res)=>{
  const course = await Course.findById(req.params.id).populate('teacher');
  const s = await Setting.findOne({key:'bkash_number'});
  const bkashNumber = s ? s.value : (process.env.BKASH_NUMBER || '01XXXXXXXXX');
  res.render('courses/confirm',{course, bkashNumber});
});

// buy course (student) => show bkash number then submit payment info
router.post('/:id/buy', buyLimiter, ensureAuth, ensureRole('student'), 
  body('paidFromNumber').trim().isLength({min:5}),
  body('transactionId').trim().isLength({min:3}),
  async (req,res)=>{
    const errors = validationResult(req);
    if(!errors.isEmpty()){ req.flash('error','পেমেন্ট তথ্য সঠিক নয়'); return res.redirect('/courses/'+req.params.id); }
    const {paidFromNumber, transactionId, promoCode} = req.body;
    const course = await Course.findById(req.params.id);
    
    let finalAmount = course.price;
    let promo = null;
    
    // Validate promo code if provided
    if(promoCode && promoCode.trim()) {
      promo = await Promo.findOne({code: promoCode.toUpperCase(), active: true});
      if(!promo) {
        req.flash('error','প্রোমো কোডটি সঠিক নয় বা সক্রিয় নেই');
        return res.redirect('/courses/'+req.params.id);
      }
      if(promo.expiresAt && new Date(promo.expiresAt) < new Date()) {
        req.flash('error','প্রোমো কোডের মেয়াদ শেষ হয়েছে');
        return res.redirect('/courses/'+req.params.id);
      }
      if(promo.usedCount >= promo.maxUses) {
        req.flash('error','এই প্রোমো কোডের ব্যবহার সীমা শেষ');
        return res.redirect('/courses/'+req.params.id);
      }
      const discount = course.price * (promo.discount / 100);
      finalAmount = course.price - discount;
    }
    
    const payment = new Payment({
      student: req.user._id, 
      course: course._id, 
      paidFromNumber, 
      transactionId, 
      amount: course.price,
      promo: promo ? promo._id : null,
      discountedAmount: finalAmount
    });
    await payment.save();
    req.flash('success','পেমেন্ট তথ্য জমা হয়েছে। অ্যাডমিন অনুমোদনের জন্য অপেক্ষা করুন।');
    res.redirect('/courses/'+req.params.id);
  }
);

module.exports = router;
