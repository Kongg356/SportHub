// Xử lý lỗi tập trung (đặt sau cùng trong server.js).
module.exports = (err, req, res, next) => {
  if (err.name === 'CastError' || err.name === 'ValidationError') return res.status(400).json({ message: 'Dữ liệu không hợp lệ' });
  console.error(err); res.status(500).json({ message: 'Lỗi máy chủ, vui lòng thử lại' });
};
