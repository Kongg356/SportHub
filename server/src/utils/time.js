// Thời gian: lưu UTC, người dùng nhập/hiển thị giờ Việt Nam (UTC+7, không có DST)
const toUtc = (date, h) => { const [y, m, d] = date.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d, h - 7)); };
const vnHour = (d) => new Date(d.getTime() + 7 * 36e5).getUTCHours();

module.exports = { toUtc, vnHour };
