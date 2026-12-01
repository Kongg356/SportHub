const { Schema, model } = require('mongoose');
const ref = require('./_ref');

// Chống trùng lịch: mỗi giờ đặt = 1 "slot" duy nhất (courtId:timestamp).
// Index unique+sparse trên slots => MongoDB tự từ chối đặt trùng, kể cả khi đồng thời.
// Khi hủy/từ chối, $unset slots để giải phóng khung giờ.
const bookingSchema = new Schema({
  userId: ref('User'), courtId: ref('Court'),
  startAt: { type: Date, required: true }, endAt: { type: Date, required: true },   // UTC
  durationMinutes: Number, totalPrice: Number,
  status: { type: String, enum: ['pending', 'confirmed', 'rejected', 'cancelled'], default: 'pending' },
  paymentStatus: { type: String, enum: ['unpaid', 'paid'], default: 'unpaid' },
  slots: { type: [String], default: undefined },
}, { timestamps: true });
bookingSchema.index({ slots: 1 }, { unique: true, sparse: true });
bookingSchema.index({ courtId: 1, startAt: 1, endAt: 1 });

module.exports = model('Booking', bookingSchema);
