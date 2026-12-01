// [P1] Hàm tiện ích dùng chung: chọn DOM, escape HTML, định dạng tiền / ngày giờ (múi giờ VN), nhãn trạng thái.

const $ = (s) => document.querySelector(s), app = $('#app');
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const money = (n) => Number(n || 0).toLocaleString('vi-VN') + 'đ';
const TZ = { timeZone: 'Asia/Ho_Chi_Minh' };
const dt = (d) => new Date(d).toLocaleDateString('vi-VN', TZ);
const tm = (d) => new Date(d).toLocaleTimeString('vi-VN', { ...TZ, hour: '2-digit', minute: '2-digit' });
const today = () => new Date(Date.now() + 7 * 36e5).toISOString().slice(0, 10);
const LABEL = { pending: 'Chờ xác nhận', confirmed: 'Đã xác nhận', rejected: 'Bị từ chối', cancelled: 'Đã hủy', paid: 'Đã thanh toán (demo)', unpaid: 'Chưa thanh toán', active: 'Hoạt động', locked: 'Bị khóa', hidden: 'Đang ẩn' };
const badge = (s) => `<span class="badge s-${s}">${LABEL[s] || s}</span>`;
