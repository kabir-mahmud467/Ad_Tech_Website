const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const CSPReportSchema = new Schema({
  body: {type: Schema.Types.Mixed},
  userAgent: String,
  ip: String
},{timestamps:true});

module.exports = mongoose.model('CSPReport', CSPReportSchema);
