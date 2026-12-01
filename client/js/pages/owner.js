// [P5] Bảng điều khiển chủ sân: xác nhận/từ chối đặt sân, thống kê, CRUD sân (FR-10, FR-11).

async function owner() {
  if (!needRole('owner')) return;
  const [cs, bk, types] = await Promise.all([api('/owner/courts'), api('/owner/bookings'), api('/courts/types')]);
  window._cs = cs; const s = bk.stats;
  app.innerHTML = `<h2>Bảng điều khiển chủ sân</h2><div class="stats"><div class="card"><b>${s.total}</b>Lượt đặt</div><div class="card"><b>${s.pending}</b>Chờ xác nhận</div><div class="card"><b>${s.confirmed}</b>Đã xác nhận</div><div class="card"><b>${money(s.revenue)}</b>Doanh thu (demo)</div></div>
  <h3>Yêu cầu đặt sân</h3>${bk.bookings.length ? `<div class="tw card"><table><tr><th>Sân</th><th>Khách</th><th>Ngày</th><th>Giờ</th><th>Tiền</th><th>Trạng thái</th><th>Thanh toán</th><th></th></tr>${bk.bookings.map((b) => `<tr><td>${esc(b.courtId?.name)}</td><td>${esc(b.userId?.fullName)} ${esc(b.userId?.phone)}</td><td>${dt(b.startAt)}</td><td>${tm(b.startAt)}–${tm(b.endAt)}</td><td>${money(b.totalPrice)}</td><td>${badge(b.status)}</td><td>${badge(b.paymentStatus)}</td>
  <td class="row">${b.status === 'pending' ? `<button class="sm" onclick="ownerAct('${b._id}','confirm')">Xác nhận</button><button class="sm danger" onclick="ownerAct('${b._id}','reject')">Từ chối</button>` : ''}</td></tr>`).join('')}</table></div>` : '<p class="muted">Chưa có yêu cầu nào.</p>'}
  <h3>Sân của tôi</h3><div class="tw card"><table><tr><th>Tên</th><th>Loại</th><th>Giá/giờ</th><th>Giờ mở</th><th>Trạng thái</th><th></th></tr>${cs.map((c) => `<tr><td>${esc(c.name)}</td><td>${esc(c.typeId?.name)}</td><td>${money(c.pricePerHour)}</td><td>${c.openHour}h–${c.closeHour}h</td><td>${badge(c.status)}</td><td class="row"><button class="sm sec" onclick="editC('${c._id}')">Sửa</button><button class="sm sec" onclick="toggleC('${c._id}','${c.status}')">${c.status === 'active' ? 'Ẩn' : 'Hiện'}</button></td></tr>`).join('') || '<tr><td colspan="6" class="muted">Chưa có sân.</td></tr>'}</table></div>
  <h3 id="ft">Thêm sân mới</h3><form id="cf" class="card form wide"><input type="hidden" name="id"><label>Tên sân<input name="name" required></label><label>Loại sân<select name="typeId">${types.map((t) => `<option value="${t._id}">${t.icon} ${esc(t.name)}</option>`).join('')}</select></label>
  <label>Khu vực<input name="district"></label><label>Địa chỉ<input name="address"></label><label>Ảnh (URL, tùy chọn)<input name="image"></label><label>Tiện ích (cách nhau dấu phẩy)<input name="facilities"></label>
  <label>Giá/giờ (đ)<input name="pricePerHour" type="number" min="0" required></label><label>Giá cao điểm (đ)<input name="peakPrice" type="number" min="0"></label><label>Cao điểm từ (giờ)<input name="peakFrom" type="number" min="0" max="23" value="17"></label>
  <label>Giờ mở cửa<input name="openHour" type="number" min="0" max="23" value="6"></label><label>Giờ đóng cửa<input name="closeHour" type="number" min="1" max="24" value="22"></label><label>Ngày nghỉ (YYYY-MM-DD, cách nhau dấu phẩy)<input name="closedDates"></label>
  <div class="row" style="align-items:end"><button>Lưu sân</button><button type="button" class="sec" onclick="route()">Làm mới</button></div></form>`;
  $('#cf').onsubmit = (e) => {
    e.preventDefault(); const f = Object.fromEntries(new FormData(e.target)), id = f.id; delete f.id;
    const list = (v) => String(v || '').split(',').map((x) => x.trim()).filter(Boolean);
    const body = { ...f, facilities: list(f.facilities), closedDates: list(f.closedDates), pricePerHour: +f.pricePerHour, peakPrice: f.peakPrice ? +f.peakPrice : null, peakFrom: +f.peakFrom, openHour: +f.openHour, closeHour: +f.closeHour };
    act(() => api(id ? '/owner/courts/' + id : '/owner/courts', { method: id ? 'PUT' : 'POST', body }), 'Đã lưu sân');
  };
}
const ownerAct = (id, a) => act(() => api(`/owner/bookings/${id}/${a}`, { method: 'POST' }), a === 'confirm' ? 'Đã xác nhận' : 'Đã từ chối');
const toggleC = (id, s) => act(() => api('/owner/courts/' + id, { method: 'PUT', body: { status: s === 'active' ? 'hidden' : 'active' } }));
function editC(id) {
  const c = window._cs.find((x) => x._id === id), f = $('#cf');
  Object.entries({ id, name: c.name, typeId: c.typeId?._id, district: c.district, address: c.address, image: c.image, facilities: (c.facilities || []).join(', '), pricePerHour: c.pricePerHour, peakPrice: c.peakPrice, peakFrom: c.peakFrom, openHour: c.openHour, closeHour: c.closeHour, closedDates: (c.closedDates || []).join(', ') })
    .forEach(([k, v]) => { f.elements[k].value = v ?? ''; });
  $('#ft').textContent = 'Sửa sân: ' + c.name; f.scrollIntoView({ behavior: 'smooth' });
}
