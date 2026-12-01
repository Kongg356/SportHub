const jwt = require('jsonwebtoken');
const { User } = require('../models');

// auth() = cần đăng nhập; auth(['owner']) = cần đúng vai trò. Kiểm tra quyền luôn ở backend.
const auth = (roles = []) => async (req, res, next) => {
  try {
    const token = (req.headers.authorization || '').replace('Bearer ', '');
    const { id } = jwt.verify(token, process.env.JWT_SECRET);
    const u = await User.findById(id);
    if (!u || u.status !== 'active') return res.status(401).json({ message: 'Phiên đăng nhập không hợp lệ' });
    if (roles.length && !roles.includes(u.role)) return res.status(403).json({ message: 'Bạn không có quyền thực hiện thao tác này' });
    req.user = u; next();
  } catch { res.status(401).json({ message: 'Vui lòng đăng nhập' }); }
};
module.exports = { auth };
