const { Schema, model } = require('mongoose');
const ref = require('./_ref');

module.exports = model('Review', new Schema({
  userId: ref('User'), courtId: ref('Court'),
  bookingId: { ...ref('Booking'), unique: true },   // 1 đánh giá / booking
  rating: { type: Number, min: 1, max: 5, required: true }, comment: String,
}, { timestamps: true }));
