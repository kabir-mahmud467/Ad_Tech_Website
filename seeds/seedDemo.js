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
      teacher = new User({name:'ডেমো ইন্সট্রাক্টর', email:'teacher@example.com', password:hash, role:'teacher', approved:true});
      await teacher.save();
    }
    const exists = await Course.findOne({title:'প্রোগ্রাম্যাটিক অ্যাডস পরিচিতি'});
    if(!exists){
      await Course.create({title:'প্রোগ্রাম্যাটিক অ্যাডস পরিচিতি', description:'DSP, SSP, RTB এবং মিডিয়া বায়িংয়ের বেসিক বাংলায় শিখুন।', price:2490, teacher:teacher._id, videoUrl:'https://www.youtube.com/watch?v=dQw4w9WgXcQ', available:true});
      await Course.create({title:'অ্যাডভান্সড বিডিং স্ট্র্যাটেজি', description:'কম বাজেটে বেশি ROI পাওয়ার জন্য বিডিং অপ্টিমাইজেশন শিখুন।', price:3490, teacher:teacher._id, available:true});
    }
    console.log('Bangla demo seed complete');
    process.exit(0);
  }catch(e){ console.error(e); process.exit(1); }
}
