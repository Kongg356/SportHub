const { Schema, model } = require('mongoose');
const ref = require('./_ref');

module.exports = model('Payment', new Schema({
  bookingId: ref('Booking'), userId: ref('User'), amount: Number, method: String,
  transactionCode: String, status: { type: String, default: 'paid' }, paidAt: Date,
}));
