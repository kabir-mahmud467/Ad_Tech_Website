require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const User = require('../models/User');
const Course = require('../models/Course');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/adtech';
mongoose.connect(MONGODB_URI).then(()=>seed()).catch(e=>console.error(e));

async function seed(){
  try{
    let teacher = await User.findOne({email:'teacher@example.com'});
    if(!teacher){
      const hash = await bcrypt.hash('teacherpass',10);
      teacher = new User({name:'Demo Teacher', email:'teacher@example.com', password:hash, role:'teacher', approved:true});
      await teacher.save();
    }
    const exists = await Course.findOne({title:'Intro to Programmatic Ads'});
    if(!exists){
      await Course.create({title:'Intro to Programmatic Ads', description:'Learn the basics of DSPs, SSPs, and RTB.', price:19.99, teacher:teacher._id, videoUrl:'https://www.youtube.com/watch?v=dQw4w9WgXcQ', available:true});
      await Course.create({title:'Advanced Bidding Strategies', description:'Optimize bidding for maximum ROI.', price:29.99, teacher:teacher._id, available:true});
    }
    console.log('Demo seed complete');
    process.exit(0);
  }catch(e){ console.error(e); process.exit(1); }
}
