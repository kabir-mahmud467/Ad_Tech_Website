const mongoose = require('mongoose');

const schema = new mongoose.Schema({
  code: { type: String, unique: true, required: true, uppercase: true },
  discount: { type: Number, required: true, min: 0, max: 100 }, // percentage
  maxUses: { type: Number, default: -1 }, // -1 = unlimited
  usedCount: { type: Number, default: 0 },
  active: { type: Boolean, default: true },
  expiresAt: { type: Date, default: null },
  courses: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Course' }], // empty = all courses
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Promo', schema);
