require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const User = require('../models/User');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/adtech';
mongoose.connect(MONGODB_URI).then(()=>ensure()).catch(e=>{console.error(e);process.exit(1)});

async function ensure(){
  const email = process.env.ADMIN_EMAIL || 'admin@example.com';
  const pass = process.env.ADMIN_PASSWORD || 'adminpass';
  let admin = await User.findOne({email});
  const hash = await bcrypt.hash(pass,10);
  if(admin){
    admin.password = hash;
    admin.role = 'admin';
    admin.approved = true;
    await admin.save();
    console.log('admin updated');
  } else {
    admin = new User({name:'Admin', email, password:hash, role:'admin', approved:true});
    await admin.save();
    console.log('admin created');
  }
  process.exit(0);
}
