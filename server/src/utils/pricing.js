// Giá theo giờ: dùng giá cao điểm nếu sân có cấu hình và giờ >= peakFrom.
const priceAt = (c, h) => (c.peakPrice && h >= c.peakFrom ? c.peakPrice : c.pricePerHour);

module.exports = { priceAt };
