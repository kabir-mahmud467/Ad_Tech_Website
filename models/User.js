const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const UserSchema = new Schema({
  name: {type:String, required:true},
  email: {type:String, required:true, unique:true, lowercase:true},
  password: {type:String, required:true},
  role: {type:String, enum:['student','teacher','admin'], default:'student'},
  approved: {type:Boolean, default:false},
  userId: {type:String, unique:true, sparse:true}, // Generated on payment confirmation for students
  phone: String,
  address: String,
  bio: String,
  social: {
    facebook: String,
    twitter: String,
    linkedin: String,
  }
},{timestamps:true});

module.exports = mongoose.model('User', UserSchema);
