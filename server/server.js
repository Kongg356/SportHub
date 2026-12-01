require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const path = require('path');
const express = require('express');
const mongoose = require('mongoose');
const { Booking } = require('./src/models');

if (!process.env.JWT_SECRET || !process.env.MONGODB_URI) { console.error('Thiếu JWT_SECRET hoặc MONGODB_URI — xem .env.example'); process.exit(1); }
const app = express();
app.use(express.json({ limit: '100kb' }));
app.use('/api', require('./src/routes'));
app.use('/api', (req, res) => res.status(404).json({ message: 'API không tồn tại' }));
app.use(express.static(path.join(__dirname, '..', 'client')));
app.use((err, req, res, next) => {
  if (err.name === 'CastError' || err.name === 'ValidationError') return res.status(400).json({ message: 'Dữ liệu không hợp lệ' });
  console.error(err); res.status(500).json({ message: 'Lỗi máy chủ, vui lòng thử lại' });
});

mongoose.connect(process.env.MONGODB_URI).then(async () => {
  await Booking.init();   // đảm bảo unique index chống trùng lịch đã được tạo
  app.listen(process.env.PORT || 3000, () => console.log(`SportHub chạy tại http://localhost:${process.env.PORT || 3000}`));
}).catch((e) => { console.error('Không kết nối được MongoDB:', e.message); process.exit(1); });
