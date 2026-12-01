// Chủ sân (FR-10, FR-11): luôn kiểm tra quyền sở hữu
const router = require('express').Router();
const { Court, Booking } = require('../models');
const { auth } = require('../middleware/auth');
const { w, bad } = require('../utils/http');

const FIELDS = ['typeId', 'name', 'district', 'address', 'image', 'facilities', 'pricePerHour', 'peakPrice', 'peakFrom', 'openHour', 'closeHour', 'closedDates', 'status'];
const pick = (o) => Object.fromEntries(FIELDS.filter((k) => o[k] !== undefined).map((k) => [k, o[k]]));
const validCourt = (d) => (d.openHour === undefined || d.closeHour === undefined || d.openHour < d.closeHour) && (d.pricePerHour === undefined || d.pricePerHour >= 0);

router.get('/owner/courts', auth(['owner']), w(async (req, res) =>
  res.json(await Court.find({ ownerId: req.user._id }).sort('-createdAt').populate('typeId', 'name icon'))));
router.post('/owner/courts', auth(['owner']), w(async (req, res) => {
  const d = pick(req.body);
  if (!d.name || !d.typeId || d.pricePerHour === undefined || !validCourt(d)) return bad(res, 'Thông tin sân không hợp lệ');
  res.status(201).json(await Court.create({ ...d, ownerId: req.user._id }));
}));
router.put('/owner/courts/:id', auth(['owner']), w(async (req, res) => {
  const d = pick(req.body);
  if (!validCourt(d)) return bad(res, 'Thông tin sân không hợp lệ');
  const c = await Court.findOneAndUpdate({ _id: req.params.id, ownerId: req.user._id }, d, { new: true });
  c ? res.json(c) : bad(res, 'Không tìm thấy sân của bạn', 404);
}));
router.get('/owner/bookings', auth(['owner']), w(async (req, res) => {
  const ids = (await Court.find({ ownerId: req.user._id }, '_id')).map((c) => c._id);
  const bookings = await Booking.find({ courtId: { $in: ids } }).sort('-createdAt').limit(100)
    .populate('courtId', 'name').populate('userId', 'fullName phone');
  const stats = { total: bookings.length, pending: bookings.filter((b) => b.status === 'pending').length,
    confirmed: bookings.filter((b) => b.status === 'confirmed').length,
    revenue: bookings.filter((b) => b.paymentStatus === 'paid' && ['pending', 'confirmed'].includes(b.status)).reduce((s, b) => s + b.totalPrice, 0) };
  res.json({ stats, bookings });
}));
router.post('/owner/bookings/:id/:action', auth(['owner']), w(async (req, res) => {
  const { id, action } = req.params;
  const b = await Booking.findById(id);
  if (!b || !(await Court.exists({ _id: b.courtId, ownerId: req.user._id }))) return bad(res, 'Không tìm thấy lượt đặt', 404);
  if (b.status !== 'pending') return bad(res, 'Lượt đặt không ở trạng thái chờ xử lý', 409);
  if (action === 'confirm') await Booking.updateOne({ _id: id }, { status: 'confirmed' });
  else if (action === 'reject') await Booking.updateOne({ _id: id }, { status: 'rejected', $unset: { slots: 1 } });
  else return bad(res, 'Hành động không hợp lệ');
  res.json({ ok: true });
}));

module.exports = router;
