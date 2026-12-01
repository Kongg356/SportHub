// Dữ liệu DEMO (không phải dữ liệu thật). Chạy: npm run seed
require('dotenv').config({ path: require('path').join(__dirname, '..', '..', '.env') });
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const { User, CourtType, Court, Booking } = require('./models');

(async () => {
  await mongoose.connect(process.env.MONGODB_URI);
  await Promise.all([User, CourtType, Court, Booking].map((m) => m.deleteMany({})));
  const mk = async (fullName, email, role, pw) => User.create({ fullName, email, role, phone: '0900000000', passwordHash: await bcrypt.hash(pw, 10) });
  await mk('Quản trị viên', 'admin@sporthub.vn', 'admin', 'admin123');
  const owner = await mk('Chủ sân Demo', 'owner@sporthub.vn', 'owner', 'owner123');
  const player = await mk('Người chơi Demo', 'player@sporthub.vn', 'player', 'player123');
  const T = {};
  for (const [n, i] of [['Bóng đá', '⚽'], ['Cầu lông', '🏸'], ['Bóng rổ', '🏀'], ['Bóng chuyền', '🏐'], ['Tennis', '🎾']]) T[n] = await CourtType.create({ name: n, icon: i });
  const mkC = (typ, name, district, address, price, peak, fac) => Court.create({
    ownerId: owner._id, typeId: T[typ]._id, name: `${name} (demo)`, district, address, pricePerHour: price, peakPrice: peak, peakFrom: 17, facilities: fac });
  const c1 = await mkC('Bóng đá', 'Sân bóng mini Cao Thắng', 'Phường Tân Lập', '12 Nguyễn Chí Thanh', 250000, 350000, ['Đèn chiếu sáng', 'Bãi giữ xe', 'Phòng thay đồ', 'Nước uống']);
  await mkC('Bóng đá', 'Sân cỏ nhân tạo Thống Nhất', 'Phường Thống Nhất', '45 Lê Duẩn', 300000, 400000, ['Đèn chiếu sáng', 'Bãi giữ xe']);
  await mkC('Cầu lông', 'Nhà thi đấu cầu lông Ea Tam', 'Phường Ea Tam', '8 Y Wang', 80000, 100000, ['Sàn gỗ', 'Điều hòa', 'Bãi giữ xe']);
  await mkC('Cầu lông', 'Sân cầu lông Tân Hòa', 'Phường Tân Hòa', '120 Phan Chu Trinh', 60000, 80000, ['Đèn LED', 'Nước uống']);
  await mkC('Bóng rổ', 'Sân bóng rổ Tân Tiến', 'Phường Tân Tiến', '5 Hùng Vương', 150000, 200000, ['Mái che', 'Đèn chiếu sáng']);
  await mkC('Tennis', 'Sân tennis Thành Nhất', 'Phường Thành Nhất', '77 Nguyễn Tất Thành', 200000, 280000, ['Đèn chiếu sáng', 'Phòng thay đồ']);
  await mkC('Bóng chuyền', 'Sân bóng chuyền Tự An', 'Phường Tự An', '30 Trần Quý Cáp', 100000, 120000, ['Cát/nền tiêu chuẩn']);
  // 1 lượt đặt đã hoàn thành trong quá khứ để demo chức năng đánh giá
  const end = new Date(Date.now() - 36e5 * 24), start = new Date(end - 36e5);
  await Booking.create({ userId: player._id, courtId: c1._id, startAt: start, endAt: end, durationMinutes: 60, totalPrice: 250000, status: 'confirmed', paymentStatus: 'paid' });
  console.log('Seed xong.\n admin@sporthub.vn / admin123\n owner@sporthub.vn / owner123\n player@sporthub.vn / player123');
  process.exit(0);
})();
