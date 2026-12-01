# SportHub — Phân công nhiệm vụ cho 5 thành viên

Mỗi người phụ trách **một nhóm chức năng theo chiều dọc**: model + API (server) + giao diện (client) của chức năng đó. Nhờ vậy mỗi người chủ yếu sửa file của mình, hạn chế xung đột khi merge.

## 1. Bảng phân công

| | Vai trò | Server (`server/`) | Client (`client/`) |
|---|---|---|---|
| **P1** | **Nền tảng & Tài khoản** (trưởng nhóm, tích hợp) | `server.js`<br>`src/middleware/auth.js`, `errorHandler.js`<br>`src/utils/http.js`<br>`src/models/User.js`, `_ref.js`, `index.js`<br>`src/routes/auth.routes.js`, `routes/index.js` | `index.html`<br>`js/core/*` (utils, api, ui, layout, router)<br>`js/pages/auth.js` (đăng nhập, đăng ký, hồ sơ)<br>`css/base.css` |
| **P2** | **Danh mục sân & Trang chủ** | `src/models/CourtType.js`, `Court.js`<br>`src/routes/court.routes.js` (danh sách, lọc, chi tiết)<br>`src/utils/pricing.js`<br>`src/seed.js` (dữ liệu demo) | `js/pages/home.js` (tìm kiếm + lọc)<br>`js/pages/court-detail.js` (thông tin sân + khung trang)<br>`css/court.css` (hero, thẻ sân, chi tiết) |
| **P3** | **Đặt sân & Lịch trống** | `src/models/Booking.js` (chống trùng lịch)<br>`src/routes/booking.routes.js` (availability, đặt, hủy, lịch của tôi)<br>`src/utils/time.js` | `js/components/booking-panel.js` (chọn ngày/giờ, gửi yêu cầu)<br>`js/pages/my-bookings.js` (lịch sử + hủy)<br>phần `.slot(s)` trong `css/court.css` |
| **P4** | **Thanh toán, Đánh giá & Kiểm thử** | `src/models/Payment.js`, `Review.js`<br>`src/routes/payment.routes.js`<br>`src/routes/review.routes.js` | `js/components/payment.js`<br>`js/components/reviews.js`<br>phần `.rev` trong `css/court.css` |
| **P5** | **Chủ sân & Quản trị viên** | `src/routes/owner.routes.js`<br>`src/routes/admin.routes.js` | `js/pages/owner.js` (dashboard, CRUD sân, duyệt đặt)<br>`js/pages/admin.js`<br>`css/dashboard.css` |

## 2. Việc cụ thể của từng người

**P1 – Nền tảng & Tài khoản**
- Giữ khung dự án chạy ổn: kết nối MongoDB, nạp `.env`, bắt lỗi tập trung, middleware phân quyền `auth(['role'])`.
- API đăng ký / đăng nhập / cập nhật hồ sơ; giao diện đăng nhập, đăng ký, hồ sơ, thanh điều hướng theo vai trò.
- Là người **duy nhất sửa file dùng chung** (`routes/index.js`, `models/index.js`, `core/router.js`, `index.html`). Người khác cần thêm route/trang mới thì nhờ P1 hoặc tạo PR để P1 duyệt.
- Review PR, merge, viết `README`, kiểm tra bản demo cuối.

**P2 – Danh mục sân & Trang chủ**
- Model sân + loại sân; API danh sách (lọc theo tên, loại, khu vực, giá; sắp xếp), chi tiết sân.
- Trang chủ (tìm kiếm + bộ lọc), thẻ sân, trang chi tiết (thông tin, tiện ích, giá cao điểm).
- Viết `seed.js` dữ liệu demo cho cả nhóm dùng (tài khoản admin/owner/player, sân, 1 lượt đặt đã hoàn thành).
- Trang `court-detail.js` chỉ dựng khung rồi gọi `renderBookingPanel(id)` (P3) và `renderReviews(id, reviews)` (P4).

**P3 – Đặt sân & Lịch trống** (phần khó nhất về logic)
- API lịch trống theo ngày; API đặt sân (kiểm tra giờ mở cửa, ngày nghỉ, tối đa 4 giờ, không đặt quá khứ).
- Chống trùng lịch bằng unique index trên `slots` — cần test đặt đồng thời. Hủy trước giờ chơi ≥ 2 giờ, giải phóng slot.
- Giao diện chọn giờ liền nhau + tính tổng tiền; trang "Lịch đặt của tôi".
- Dùng chung `utils/time.js` (giờ VN UTC+7 ↔ UTC) và `utils/pricing.js` (P2).

**P4 – Thanh toán, Đánh giá & Kiểm thử**
- Thanh toán **mô phỏng** (không giao dịch thật) và nút "Thanh toán thử" trong trang lịch đặt.
- Đánh giá: chỉ người có booking đã xác nhận + đã hoàn thành, mỗi booking 1 đánh giá; cập nhật điểm trung bình của sân.
- Vì khối lượng code ít hơn, P4 thêm: **kiểm thử tích hợp toàn hệ thống** (kịch bản player → owner → admin), danh sách lỗi gửi lại cho từng người, và tài liệu API (21 endpoint).

**P5 – Chủ sân & Quản trị viên**
- Chủ sân: thống kê, danh sách yêu cầu đặt, xác nhận/từ chối, thêm/sửa/ẩn sân. Luôn kiểm tra quyền sở hữu sân ở backend.
- Quản trị viên: khóa/mở khóa người dùng, ẩn/hiện sân.
- Sở hữu `css/dashboard.css` (bảng, badge trạng thái, ô thống kê) — các trang khác cũng dùng `.badge`, `table`.

## 3. Hợp đồng giữa các phần (đừng đổi tên khi chưa báo nhau)

| Ai gọi → ai | Giao diện |
|---|---|
| P2 `court-detail.js` → P3 | `renderBookingPanel(courtId)` — vẽ vào `#booking-panel` |
| P2 `court-detail.js` → P4 | `renderReviews(courtId, reviews)` — vẽ vào `#reviews-panel` |
| P3 `my-bookings.js` → P4 | `payB(bookingId)` trong `components/payment.js` |
| Tất cả client → P1 | `api(path, {method, body})`, `act(fn, msg)`, `toast(msg, isErr)`, `needRole(...roles)`, `money()`, `dt()`, `tm()`, `esc()`, `badge()` |
| Tất cả server → P1 | `auth(['player'\|'owner'\|'admin'])`, `w(handler)`, `bad(res, msg, code)` |
| P3, P4 → P2/P3 | model `Court`, `Booking`; `priceAt()`, `toUtc()`, `vnHour()` |

API trả lỗi dạng `{ "message": "..." }`; client hiển thị thẳng `message` đó.

## 4. Cấu trúc thư mục sau khi tách

```
sporthub/
├── .env.example            (P1)  — copy thành .env rồi điền
├── PHAN_CONG.md
├── server/
│   ├── server.js                       (P1)
│   └── src/
│       ├── models/   User(P1) CourtType(P2) Court(P2) Booking(P3) Payment(P4) Review(P4) index _ref(P1)
│       ├── middleware/  auth.js errorHandler.js        (P1)
│       ├── utils/       http.js(P1) time.js(P3) pricing.js(P2)
│       ├── routes/      auth(P1) court(P2) booking(P3) payment(P4) review(P4) owner(P5) admin(P5) index(P1)
│       └── seed.js                     (P2)
└── client/
    ├── index.html                      (P1)
    ├── css/    base(P1) court(P2,P3,P4) dashboard(P5)
    └── js/
        ├── core/        utils api ui layout router      (P1)
        ├── components/  booking-panel(P3) reviews(P4) payment(P4)
        └── pages/       auth(P1) home(P2) court-detail(P2) my-bookings(P3) owner(P5) admin(P5)
```

Client dùng script thường (không bundler), nạp theo thứ tự trong `index.html`: `core → components → pages → router`. Thêm file JS mới thì thêm thẻ `<script>` **trước** `core/router.js`.

## 5. Quy trình làm việc đề xuất

1. P1 tạo repo Git, đẩy khung này lên nhánh `main`. Mỗi người tạo nhánh `feature/p2-courts`, `feature/p3-booking`, …
2. Mỗi người **chỉ sửa file của mình**; cần sửa file người khác thì báo trong nhóm hoặc tạo PR cho chủ file duyệt.
3. Commit nhỏ, pull `main` thường xuyên; merge qua Pull Request, P1 duyệt.
4. Thứ tự gợi ý: **P1 (đăng nhập)** + **P2 (sân, seed)** làm trước → **P3 (đặt sân)** → **P4 (thanh toán, đánh giá)** và **P5 (chủ sân, admin)** làm song song khi đã có dữ liệu seed → P4 chạy kiểm thử tích hợp → P1 chốt bản demo.

## 6. Chạy dự án

```bash
cp .env.example .env          # sửa JWT_SECRET (chuỗi ngẫu nhiên dài), MONGODB_URI
cd server && npm install
npm run seed                  # tạo dữ liệu demo
npm start                     # http://localhost:3000
```

Tài khoản demo: `admin@sporthub.vn / admin123` · `owner@sporthub.vn / owner123` · `player@sporthub.vn / player123`

> **Bảo mật:** không commit file `.env` (đã nằm trong `.gitignore`). Bản zip ban đầu có chứa `.env` kèm `JWT_SECRET` thật — hãy **tạo `JWT_SECRET` mới** trước khi triển khai ở đâu đó.
