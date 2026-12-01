// Tài khoản (FR-01, FR-02) — đăng xuất xử lý phía client (xóa token)
const router = require('express').Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { User } = require('../models');
const { auth } = require('../middleware/auth');
const { w, bad } = require('../utils/http');

const sign = (u) => jwt.sign({ id: u._id }, process.env.JWT_SECRET, { expiresIn: '7d' });
const pub = (u) => ({ id: u._id, fullName: u.fullName, email: u.email, phone: u.phone, role: u.role });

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

module.exports = router;
