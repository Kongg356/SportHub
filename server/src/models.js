const mongoose = require('mongoose');
const { Schema, model } = mongoose;
const ref = (r) => ({ type: Schema.Types.ObjectId, ref: r, required: true });

const User = model('User', new Schema({
  fullName: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  passwordHash: { type: String, required: true },
  phone: String,
  role: { type: String, enum: ['player', 'owner', 'admin'], default: 'player' },
  status: { type: String, enum: ['active', 'locked'], default: 'active' },
}, { timestamps: true }));

const CourtType = model('CourtType', new Schema({
  name: { type: String, required: true, unique: true }, icon: String,
}));

const Court = model('Court', new Schema({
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
const Booking = model('Booking', bookingSchema);

const Payment = model('Payment', new Schema({
  bookingId: ref('Booking'), userId: ref('User'), amount: Number, method: String,
  transactionCode: String, status: { type: String, default: 'paid' }, paidAt: Date,
}));

const Review = model('Review', new Schema({
  userId: ref('User'), courtId: ref('Court'),
  bookingId: { ...ref('Booking'), unique: true },   // 1 đánh giá / booking
  rating: { type: Number, min: 1, max: 5, required: true }, comment: String,
}, { timestamps: true }));

module.exports = { User, CourtType, Court, Booking, Payment, Review };
