const router = require('express').Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { User, CourtType, Court, Booking, Payment, Review } = require('./models');
const { auth } = require('./auth');

const w = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
const bad = (res, m, c = 400) => res.status(c).json({ message: m });
const sign = (u) => jwt.sign({ id: u._id }, process.env.JWT_SECRET, { expiresIn: '7d' });
const pub = (u) => ({ id: u._id, fullName: u.fullName, email: u.email, phone: u.phone, role: u.role });

// ---------- Thời gian: lưu UTC, người dùng nhập/hiển thị giờ Việt Nam (UTC+7, không có DST)
const toUtc = (date, h) => { const [y, m, d] = date.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d, h - 7)); };
const vnHour = (d) => new Date(d.getTime() + 7 * 36e5).getUTCHours();
const MAX_HOURS = 4;
const priceAt = (c, h) => (c.peakPrice && h >= c.peakFrom ? c.peakPrice : c.pricePerHour);

// ---------- Tài khoản (FR-01, FR-02) — đăng xuất xử lý phía client (xóa token)
router.post('/auth/register', w(async (req, res) => {
  const { fullName, email, password, phone, role } = req.body;
  if (!fullName || !/^\S+@\S+\.\S+$/.test(email || '') || (password || '').length < 6)
    return bad(res, 'Thông tin không hợp lệ (mật khẩu tối thiểu 6 ký tự)');
  if (await User.exists({ email: email.toLowerCase() })) return bad(res, 'Email đã được sử dụng', 409);
  const u = await User.create({ fullName, email, phone, role: role === 'owner' ? 'owner' : 'player', passwordHash: await bcrypt.hash(password, 10) });
  res.status(201).json({ token: sign(u), user: pub(u) });
}));
router.post('/auth/login', w(async (req, res) => {
  const u = await User.findOne({ email: String(req.body.email || '').toLowerCase() });
  if (!u || !(await bcrypt.compare(String(req.body.password || ''), u.passwordHash))) return bad(res, 'Email hoặc mật khẩu không đúng', 401);
  if (u.status !== 'active') return bad(res, 'Tài khoản đã bị khóa', 403);
  res.json({ token: sign(u), user: pub(u) });
}));
router.put('/auth/me', auth(), w(async (req, res) => {
  const { fullName, phone } = req.body;
  if (!fullName) return bad(res, 'Họ tên không được để trống');
  Object.assign(req.user, { fullName, phone }); await req.user.save();
  res.json(pub(req.user));
}));

// ---------- Sân: danh sách, lọc, chi tiết (FR-03..06)
router.get('/courts/types', w(async (req, res) => res.json(await CourtType.find().sort('name'))));
router.get('/courts', w(async (req, res) => {
  const { q, typeId, district, minPrice, maxPrice, sort } = req.query;
  const f = { status: 'active' };
  const rx = (s) => new RegExp(String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
  if (q) f.name = rx(q);
  if (district) f.district = rx(district);
  if (typeId) f.typeId = typeId;
  if (minPrice || maxPrice) f.pricePerHour = { ...(minPrice && { $gte: +minPrice }), ...(maxPrice && { $lte: +maxPrice }) };
  const s = { price_asc: { pricePerHour: 1 }, price_desc: { pricePerHour: -1 }, rating: { ratingAvg: -1 } }[sort] || { createdAt: -1 };
  res.json(await Court.find(f).sort(s).populate('typeId', 'name icon'));
}));
router.get('/courts/:id', w(async (req, res) => {
  const c = await Court.findById(req.params.id).populate('typeId', 'name icon');
  if (!c || c.status !== 'active') return bad(res, 'Không tìm thấy sân', 404);
  const reviews = await Review.find({ courtId: c._id }).sort('-createdAt').limit(20).populate('userId', 'fullName');
  res.json({ ...c.toObject(), reviews });
}));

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

// ---------- Đặt sân (FR-07..09)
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

// Thanh toán MÔ PHỎNG (demo) — không phải giao dịch thật (FR-12)
router.post('/bookings/:id/pay', auth(['player']), w(async (req, res) => {
  const b = await Booking.findOne({ _id: req.params.id, userId: req.user._id });
  if (!b) return bad(res, 'Không tìm thấy lượt đặt', 404);
  if (!['pending', 'confirmed'].includes(b.status) || b.paymentStatus === 'paid') return bad(res, 'Không thể thanh toán lượt đặt này', 409);
  const p = await Payment.create({ bookingId: b._id, userId: req.user._id, amount: b.totalPrice, method: req.body.method || 'demo',
    transactionCode: 'DEMO-' + Date.now().toString(36).toUpperCase(), paidAt: new Date() });
  await Booking.updateOne({ _id: b._id }, { paymentStatus: 'paid' });
  res.json(p);
}));

// Đánh giá: chỉ người có booking đã xác nhận và đã hoàn thành, mỗi booking 1 đánh giá (FR-13)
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

// ---------- Chủ sân (FR-10, FR-11): luôn kiểm tra quyền sở hữu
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

// ---------- Quản trị viên (FR-14)
router.get('/admin/users', auth(['admin']), w(async (req, res) => res.json(await User.find().select('-passwordHash').sort('-createdAt'))));
router.patch('/admin/users/:id/toggle', auth(['admin']), w(async (req, res) => {
  const u = await User.findById(req.params.id);
  if (!u) return bad(res, 'Không tìm thấy người dùng', 404);
  if (u.role === 'admin') return bad(res, 'Không thể khóa quản trị viên', 403);
  u.status = u.status === 'active' ? 'locked' : 'active'; await u.save(); res.json({ status: u.status });
}));
router.get('/admin/courts', auth(['admin']), w(async (req, res) => res.json(await Court.find().sort('-createdAt').populate('ownerId', 'fullName'))));
router.patch('/admin/courts/:id/toggle', auth(['admin']), w(async (req, res) => {
  const c = await Court.findById(req.params.id);
  if (!c) return bad(res, 'Không tìm thấy sân', 404);
  c.status = c.status === 'active' ? 'hidden' : 'active'; await c.save(); res.json({ status: c.status });
}));

module.exports = router;
