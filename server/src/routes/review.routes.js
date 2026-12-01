// Đánh giá: chỉ người có booking đã xác nhận và đã hoàn thành, mỗi booking 1 đánh giá (FR-13)
const router = require('express').Router();
const { Court, Booking, Review } = require('../models');
const { auth } = require('../middleware/auth');
const { w, bad } = require('../utils/http');

router.post('/courts/:id/reviews', auth(['player']), w(async (req, res) => {
  const rating = Number(req.body.rating);
  if (!(rating >= 1 && rating <= 5)) return bad(res, 'Điểm đánh giá từ 1 đến 5');
  const done = await Booking.find({ userId: req.user._id, courtId: req.params.id, status: 'confirmed', endAt: { $lt: new Date() } });
  const used = (await Review.find({ userId: req.user._id, courtId: req.params.id })).map((r) => String(r.bookingId));
  const b = done.find((x) => !used.includes(String(x._id)));
  if (!b) return bad(res, 'Bạn cần có lượt đặt đã hoàn thành (chưa đánh giá) tại sân này', 403);
  await Review.create({ userId: req.user._id, courtId: b.courtId, bookingId: b._id, rating, comment: String(req.body.comment || '').slice(0, 500) });
  const all = await Review.find({ courtId: b.courtId });
  await Court.updateOne({ _id: b.courtId }, { ratingCount: all.length, ratingAvg: all.reduce((s, r) => s + r.rating, 0) / all.length });
  res.status(201).json({ ok: true });
}));

module.exports = router;
