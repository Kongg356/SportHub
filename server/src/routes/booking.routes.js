// Lịch trống (FR-06) + Đặt sân / hủy (FR-07..09)
const router = require('express').Router();
const { Court, Booking } = require('../models');
const { auth } = require('../middleware/auth');
const { w, bad } = require('../utils/http');
const { toUtc, vnHour } = require('../utils/time');
const { priceAt } = require('../utils/pricing');

const MAX_HOURS = 4;

// Lịch trống theo ngày (FR-06)
router.get('/courts/:id/availability', w(async (req, res) => {
  const { date } = req.query;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date || '')) return bad(res, 'Ngày không hợp lệ');
  const c = await Court.findById(req.params.id);
  if (!c || c.status !== 'active') return bad(res, 'Không tìm thấy sân', 404);
  const busy = new Set();
  const list = await Booking.find({ courtId: c._id, slots: { $exists: true }, startAt: { $gte: toUtc(date, 0), $lt: toUtc(date, 24) } });
  list.forEach((b) => { for (let h = vnHour(b.startAt); h < vnHour(b.startAt) + b.durationMinutes / 60; h++) busy.add(h); });
  const closed = c.closedDates.includes(date);
  const hours = [];
  for (let h = c.openHour; h < c.closeHour; h++)
    hours.push({ hour: h, price: priceAt(c, h), available: !closed && !busy.has(h) && toUtc(date, h) > new Date() });
  res.json({ openHour: c.openHour, closeHour: c.closeHour, closed, hours });
}));

// Đặt sân (FR-07..09)
router.post('/bookings', auth(['player']), w(async (req, res) => {
  const { courtId, date } = req.body, sh = req.body.startHour, eh = req.body.endHour;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date || '') || !Number.isInteger(sh) || !Number.isInteger(eh)) return bad(res, 'Dữ liệu đặt sân không hợp lệ');
  if (sh >= eh) return bad(res, 'Giờ bắt đầu phải trước giờ kết thúc');
  if (eh - sh > MAX_HOURS) return bad(res, `Tối đa ${MAX_HOURS} giờ cho mỗi lượt đặt`);
  const c = await Court.findById(courtId);
  if (!c || c.status !== 'active') return bad(res, 'Sân không tồn tại hoặc đang tạm ngưng', 404);
  if (sh < c.openHour || eh > c.closeHour) return bad(res, `Sân chỉ mở từ ${c.openHour}h đến ${c.closeHour}h`);
  if (c.closedDates.includes(date)) return bad(res, 'Sân nghỉ vào ngày này');
  const startAt = toUtc(date, sh), endAt = toUtc(date, eh);
  if (startAt <= new Date()) return bad(res, 'Không thể đặt thời điểm đã qua');
  const slots = []; let total = 0;
  for (let h = sh; h < eh; h++) { slots.push(`${c._id}:${toUtc(date, h).getTime()}`); total += priceAt(c, h); }
  try {
    const b = await Booking.create({ userId: req.user._id, courtId: c._id, startAt, endAt, durationMinutes: (eh - sh) * 60, totalPrice: total, slots });
    res.status(201).json(b);
  } catch (e) {
    if (e.code === 11000) return bad(res, 'Khung giờ này vừa có người đặt, vui lòng chọn giờ khác', 409);
    throw e;
  }
}));
router.get('/bookings/mine', auth(['player']), w(async (req, res) =>
  res.json(await Booking.find({ userId: req.user._id }).sort('-startAt').populate('courtId', 'name address'))));

router.post('/bookings/:id/cancel', auth(['player']), w(async (req, res) => {
  const b = await Booking.findOne({ _id: req.params.id, userId: req.user._id });
  if (!b) return bad(res, 'Không tìm thấy lượt đặt', 404);
  if (!['pending', 'confirmed'].includes(b.status)) return bad(res, 'Lượt đặt này không thể hủy', 409);
  if (b.startAt - Date.now() < 2 * 36e5) return bad(res, 'Chỉ được hủy trước giờ chơi ít nhất 2 giờ', 409);
  await Booking.updateOne({ _id: b._id }, { status: 'cancelled', $unset: { slots: 1 } });   // giải phóng khung giờ
  res.json({ ok: true });
}));

module.exports = router;
