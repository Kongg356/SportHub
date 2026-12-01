// Thanh toán MÔ PHỎNG (demo) — không phải giao dịch thật (FR-12)
const router = require('express').Router();
const { Booking, Payment } = require('../models');
const { auth } = require('../middleware/auth');
const { w, bad } = require('../utils/http');

router.post('/bookings/:id/pay', auth(['player']), w(async (req, res) => {
  const b = await Booking.findOne({ _id: req.params.id, userId: req.user._id });
  if (!b) return bad(res, 'Không tìm thấy lượt đặt', 404);
  if (!['pending', 'confirmed'].includes(b.status) || b.paymentStatus === 'paid') return bad(res, 'Không thể thanh toán lượt đặt này', 409);
  const p = await Payment.create({ bookingId: b._id, userId: req.user._id, amount: b.totalPrice, method: req.body.method || 'demo',
    transactionCode: 'DEMO-' + Date.now().toString(36).toUpperCase(), paidAt: new Date() });
  await Booking.updateOne({ _id: b._id }, { paymentStatus: 'paid' });
  res.json(p);
}));

module.exports = router;
