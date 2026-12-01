// Quản trị viên (FR-14)
const router = require('express').Router();
const { User, Court } = require('../models');
const { auth } = require('../middleware/auth');
const { w, bad } = require('../utils/http');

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
