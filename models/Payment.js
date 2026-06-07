const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const PaymentSchema = new Schema({
  student: {type: Schema.Types.ObjectId, ref:'User'},
  course: {type: Schema.Types.ObjectId, ref:'Course'},
  paidFromNumber: String,
  transactionId: String,
  amount: Number,
  promo: {type: Schema.Types.ObjectId, ref:'Promo'},
  discountedAmount: Number,
  approved: {type:Boolean, default:false}
},{timestamps:true});

module.exports = mongoose.model('Payment', PaymentSchema);
