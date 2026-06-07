const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const CourseSchema = new Schema({
  title: {type:String, required:true},
  description: String,
  price: {type:Number, default:0},
  teacher: {type: Schema.Types.ObjectId, ref:'User'},
  videoUrl: String,
  facebookGroup: String, // Private FB group link
  available: {type:Boolean, default:false},
  students: [{type: Schema.Types.ObjectId, ref:'User'}]
},{timestamps:true});

module.exports = mongoose.model('Course', CourseSchema);
