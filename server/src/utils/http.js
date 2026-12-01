// w: bọc handler async để lỗi được chuyển sang errorHandler; bad: trả lỗi JSON gọn.
const w = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
const bad = (res, m, c = 400) => res.status(c).json({ message: m });

module.exports = { w, bad };
