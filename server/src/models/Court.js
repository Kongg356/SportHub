const { Schema, model } = require('mongoose');
const ref = require('./_ref');

module.exports = model('Court', new Schema({
  ownerId: { ...ref('User'), index: true },
  typeId: ref('CourtType'),
  name: { type: String, required: true, trim: true },
  district: String, address: String, image: String,
  facilities: [String],
  pricePerHour: { type: Number, required: true, min: 0 },
  peakPrice: Number,                       // giá giờ cao điểm (từ peakFrom)
  peakFrom: { type: Number, default: 17 },
  openHour: { type: Number, default: 6 },
  closeHour: { type: Number, default: 22 },
  closedDates: [String],                   // YYYY-MM-DD
  status: { type: String, enum: ['active', 'hidden'], default: 'active' },
  ratingAvg: { type: Number, default: 0 }, ratingCount: { type: Number, default: 0 },
}, { timestamps: true }));
