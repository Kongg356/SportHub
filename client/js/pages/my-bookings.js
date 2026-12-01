// [P3] Người chơi: lịch sử đặt sân + hủy lượt đặt (FR-08, FR-09). Nút "Thanh toán thử" gọi payB() của P4.

async function myBookings() {
  if (!needRole('player')) return;
  const bs = await api('/bookings/mine');
  app.innerHTML = `<h2>Lịch đặt của tôi</h2>` + (bs.length ? `<div class="tw card"><table><tr><th>Sân</th><th>Ngày</th><th>Giờ</th><th>Tổng tiền</th><th>Trạng thái</th><th>Thanh toán</th><th></th></tr>${bs.map((b) => `<tr><td><a href="#/court/${b.courtId?._id}">${esc(b.courtId?.name)}</a></td><td>${dt(b.startAt)}</td><td>${tm(b.startAt)}–${tm(b.endAt)}</td><td>${money(b.totalPrice)}</td><td>${badge(b.status)}</td><td>${badge(b.paymentStatus)}</td>
  <td class="row">${['pending', 'confirmed'].includes(b.status) && b.paymentStatus === 'unpaid' ? `<button class="sm" onclick="payB('${b._id}')">Thanh toán thử</button>` : ''}${['pending', 'confirmed'].includes(b.status) ? `<button class="sm danger" onclick="cancelB('${b._id}')">Hủy</button>` : ''}</td></tr>`).join('')}</table></div><p class="muted">Thanh toán là mô phỏng, không phát sinh giao dịch thật. Chỉ hủy được trước giờ chơi ít nhất 2 giờ.</p>` : '<p class="muted">Bạn chưa có lượt đặt nào. <a href="#/">Tìm sân ngay</a></p>');
}
const cancelB = (id) => confirm('Hủy lượt đặt này?') && act(() => api(`/bookings/${id}/cancel`, { method: 'POST' }), 'Đã hủy lượt đặt');
