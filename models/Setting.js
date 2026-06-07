const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const SettingSchema = new Schema({
  key: {type:String, required:true, unique:true},
  value: {type:String}
},{timestamps:true});

module.exports = mongoose.model('Setting', SettingSchema);
