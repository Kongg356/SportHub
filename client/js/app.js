const $ = (s) => document.querySelector(s), app = $('#app');
const st = { user: JSON.parse(localStorage.getItem('user') || 'null'), token: localStorage.getItem('token') };
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const money = (n) => Number(n || 0).toLocaleString('vi-VN') + 'đ';
const TZ = { timeZone: 'Asia/Ho_Chi_Minh' };
const dt = (d) => new Date(d).toLocaleDateString('vi-VN', TZ);
const tm = (d) => new Date(d).toLocaleTimeString('vi-VN', { ...TZ, hour: '2-digit', minute: '2-digit' });
const today = () => new Date(Date.now() + 7 * 36e5).toISOString().slice(0, 10);
const LABEL = { pending: 'Chờ xác nhận', confirmed: 'Đã xác nhận', rejected: 'Bị từ chối', cancelled: 'Đã hủy', paid: 'Đã thanh toán (demo)', unpaid: 'Chưa thanh toán', active: 'Hoạt động', locked: 'Bị khóa', hidden: 'Đang ẩn' };
const badge = (s) => `<span class="badge s-${s}">${LABEL[s] || s}</span>`;

async function api(path, { method = 'GET', body } = {}) {
  const r = await fetch('/api' + path, { method, headers: { 'Content-Type': 'application/json', ...(st.token && { Authorization: 'Bearer ' + st.token }) }, body: body && JSON.stringify(body) });
  const d = await r.json().catch(() => ({}));
  if (r.status === 401 && st.token) { setSession(null); location.hash = '#/login'; }
  if (!r.ok) throw new Error(d.message || 'Có lỗi xảy ra, vui lòng thử lại');
  return d;
}
function toast(m, err) { const e = document.createElement('div'); e.textContent = m; if (err) e.className = 'e'; $('#toast').append(e); setTimeout(() => e.remove(), 3500); }
const act = async (fn, ok) => { try { await fn(); if (ok) toast(ok); route(); } catch (e) { toast(e.message, 1); } };
function setSession(d) {
  st.user = d?.user || null; st.token = d?.token || null;
  if (st.user) { localStorage.setItem('user', JSON.stringify(st.user)); localStorage.setItem('token', st.token); }
  else { localStorage.removeItem('user'); localStorage.removeItem('token'); }
}
function logout() { setSession(null); location.hash = '#/'; route(); }

function nav() {
  const u = st.user;
  $('#nav').innerHTML = `<a class="logo" href="#/">⚽ SportHub</a><nav><a href="#/">Trang chủ</a>` + (u
    ? `${u.role === 'player' ? '<a href="#/my">Lịch đặt của tôi</a>' : ''}${u.role === 'owner' ? '<a href="#/owner">Quản lý sân</a>' : ''}${u.role === 'admin' ? '<a href="#/admin">Quản trị</a>' : ''}<a href="#/profile">👤 ${esc(u.fullName)}</a><a href="#/" onclick="logout();return false">Đăng xuất</a>`
    : '<a href="#/login">Đăng nhập</a><a class="btn" href="#/register">Đăng ký</a>') + '</nav>';
}
const needRole = (...r) => { if (!st.user) { location.hash = '#/login'; return false; } if (!r.includes(st.user.role)) throw new Error('Bạn không có quyền truy cập trang này'); return true; };

// ---------- Trang chủ: tìm kiếm + lọc
const card = (c) => `<a class="card court" href="#/court/${c._id}"><div class="ph">${c.image ? `<img src="${esc(c.image)}" alt="" onerror="this.remove()">` : c.typeId?.icon || '🏟️'}</div>
  <h3>${esc(c.name)}</h3><p class="muted">${esc(c.typeId?.name)} · ${esc(c.district)}</p><p><b>${money(c.pricePerHour)}</b>/giờ · ⭐ ${c.ratingCount ? c.ratingAvg.toFixed(1) : 'Mới'}</p></a>`;
async function home() {
  const types = await api('/courts/types');
  app.innerHTML = `<section class="hero"><h1>Tìm và đặt sân thể thao</h1><p>Bóng đá, cầu lông, bóng rổ, bóng chuyền, tennis — xem giờ trống và đặt sân trực tuyến.</p>
  <form id="sf" class="filters"><input name="q" placeholder="Tên sân…"><select name="typeId"><option value="">Mọi loại sân</option>${types.map((t) => `<option value="${t._id}">${t.icon} ${esc(t.name)}</option>`).join('')}</select>
  <input name="district" placeholder="Khu vực"><input name="maxPrice" type="number" min="0" placeholder="Giá tối đa/giờ">
  <select name="sort"><option value="">Mới nhất</option><option value="price_asc">Giá tăng dần</option><option value="price_desc">Giá giảm dần</option><option value="rating">Đánh giá cao</option></select><button>Tìm sân</button></form></section><div id="list" class="grid"></div>`;
  const load = async () => {
    $('#list').innerHTML = '<p class="muted">Đang tải…</p>';
    try { const cs = await api('/courts?' + new URLSearchParams([...new FormData($('#sf'))].filter(([, v]) => v))); $('#list').innerHTML = cs.length ? cs.map(card).join('') : '<p class="muted">Không tìm thấy sân phù hợp.</p>'; }
    catch (e) { $('#list').innerHTML = `<p class="err">${esc(e.message)}</p>`; }
  };
  $('#sf').onsubmit = (e) => { e.preventDefault(); load(); }; load();
}

// ---------- Chi tiết sân + lịch trống + đặt sân
async function court(id) {
  const c = await api('/courts/' + id);
  let date = today(), sel = [], av;
  app.innerHTML = `<a href="#/">← Danh sách sân</a><div class="detail"><div class="card"><div class="ph" style="height:200px">${c.image ? `<img src="${esc(c.image)}" alt="" onerror="this.remove()">` : c.typeId?.icon || '🏟️'}</div>
  <h2>${esc(c.name)}</h2><p class="muted">${esc(c.typeId?.name)} · 📍 ${esc(c.address)}, ${esc(c.district)}</p>
  <p><b>${money(c.pricePerHour)}</b>/giờ${c.peakPrice ? ` · giờ cao điểm từ ${c.peakFrom}h: <b>${money(c.peakPrice)}</b>/giờ` : ''}</p><p>🕒 Mở cửa ${c.openHour}h – ${c.closeHour}h · ⭐ ${c.ratingCount ? `${c.ratingAvg.toFixed(1)} (${c.ratingCount})` : 'Chưa có đánh giá'}</p>
  <div class="tags">${(c.facilities || []).map((f) => `<span>${esc(f)}</span>`).join('')}</div></div>
  <aside class="card"><h3>Đặt sân</h3><input type="date" id="d" min="${today()}" value="${date}"><div id="slots"><p class="muted">Đang tải lịch…</p></div><p id="sum" class="muted"></p><button id="go" disabled>Gửi yêu cầu đặt sân</button></aside></div>
  <section class="card" style="margin-top:20px"><h3>Đánh giá</h3>${c.reviews.length ? c.reviews.map((r) => `<div class="rev"><b>${esc(r.userId?.fullName)}</b> · ${'⭐'.repeat(r.rating)}<br>${esc(r.comment)}</div>`).join('') : '<p class="muted">Chưa có đánh giá.</p>'}
  ${st.user?.role === 'player' ? `<form id="rf" class="form" style="margin-top:12px"><label>Điểm<select name="rating"><option>5</option><option>4</option><option>3</option><option>2</option><option>1</option></select></label><label>Nhận xét<textarea name="comment" rows="2"></textarea></label><button>Gửi đánh giá</button></form><p class="muted">Chỉ người đã hoàn thành lượt đặt tại sân này mới đánh giá được.</p>` : ''}</section>`;
  const hint = 'Chọn các giờ liền nhau (tối đa 4 giờ).';
  const sum = () => { const t = sel.reduce((s, h) => s + av.hours.find((x) => x.hour === h).price, 0); $('#sum').innerHTML = sel.length ? `${Math.min(...sel)}h – ${Math.max(...sel) + 1}h · Tổng: <b>${money(t)}</b>` : hint; $('#go').disabled = !sel.length; };
  const draw = () => {
    $('#slots').innerHTML = av.closed ? '<p class="err">Sân nghỉ vào ngày này.</p>' : `<div class="slots">${av.hours.map((h) => `<button class="slot ${sel.includes(h.hour) ? 'on' : ''}" data-h="${h.hour}" ${h.available ? '' : 'disabled'}>${h.hour}h–${h.hour + 1}h<small>${money(h.price)}</small></button>`).join('')}</div>`;
    document.querySelectorAll('.slot').forEach((b) => b.onclick = () => {
      const h = +b.dataset.h;
      if (sel.includes(h)) sel = []; else if (sel.length && sel.length < 4 && (h === Math.min(...sel) - 1 || h === Math.max(...sel) + 1)) sel.push(h); else sel = [h];
      draw(); sum();
    });
  };
  const loadSlots = async () => { sel = []; try { av = await api(`/courts/${id}/availability?date=${date}`); draw(); sum(); } catch (e) { $('#slots').innerHTML = `<p class="err">${esc(e.message)}</p>`; } };
  $('#d').onchange = (e) => { date = e.target.value; if (date) loadSlots(); };
  $('#go').onclick = async () => {
    if (!st.user) { location.hash = '#/login'; return; }
    try { await api('/bookings', { method: 'POST', body: { courtId: id, date, startHour: Math.min(...sel), endHour: Math.max(...sel) + 1 } }); toast('Đã gửi yêu cầu đặt sân!'); location.hash = '#/my'; }
    catch (e) { toast(e.message, 1); loadSlots(); }
  };
  if ($('#rf')) $('#rf').onsubmit = (e) => { e.preventDefault(); const f = Object.fromEntries(new FormData(e.target)); act(() => api(`/courts/${id}/reviews`, { method: 'POST', body: f }), 'Cảm ơn bạn đã đánh giá!'); };
  loadSlots();
}

// ---------- Đăng nhập / đăng ký / hồ sơ
const authPage = (reg) => async () => {
  app.innerHTML = `<div class="card form"><h2>${reg ? 'Đăng ký' : 'Đăng nhập'}</h2><form id="f" class="form">
  ${reg ? '<label>Họ tên<input name="fullName" required></label><label>Số điện thoại<input name="phone"></label>' : ''}
  <label>Email<input name="email" type="email" required></label><label>Mật khẩu<input name="password" type="password" minlength="6" required></label>
  ${reg ? '<label>Bạn là<select name="role"><option value="player">Người chơi</option><option value="owner">Chủ sân</option></select></label>' : ''}
  <button>${reg ? 'Tạo tài khoản' : 'Đăng nhập'}</button></form>
  <p class="muted">${reg ? 'Đã có tài khoản? <a href="#/login">Đăng nhập</a>' : 'Chưa có tài khoản? <a href="#/register">Đăng ký</a><br>Demo: player@sporthub.vn / player123'}</p></div>`;
  $('#f').onsubmit = async (e) => {
    e.preventDefault();
    try { setSession(await api(`/auth/${reg ? 'register' : 'login'}`, { method: 'POST', body: Object.fromEntries(new FormData(e.target)) })); location.hash = { owner: '#/owner', admin: '#/admin' }[st.user.role] || '#/'; }
    catch (er) { toast(er.message, 1); }
  };
};
async function profile() {
  if (!needRole('player', 'owner', 'admin')) return;
  app.innerHTML = `<div class="card form"><h2>Hồ sơ</h2><form id="f" class="form"><label>Email<input value="${esc(st.user.email)}" disabled></label><label>Họ tên<input name="fullName" value="${esc(st.user.fullName)}" required></label><label>Số điện thoại<input name="phone" value="${esc(st.user.phone)}"></label><button>Lưu</button></form></div>`;
  $('#f').onsubmit = (e) => { e.preventDefault(); act(async () => { st.user = await api('/auth/me', { method: 'PUT', body: Object.fromEntries(new FormData(e.target)) }); localStorage.setItem('user', JSON.stringify(st.user)); }, 'Đã cập nhật hồ sơ'); };
}

// ---------- Người chơi: lịch sử đặt
async function myBookings() {
  if (!needRole('player')) return;
  const bs = await api('/bookings/mine');
  app.innerHTML = `<h2>Lịch đặt của tôi</h2>` + (bs.length ? `<div class="tw card"><table><tr><th>Sân</th><th>Ngày</th><th>Giờ</th><th>Tổng tiền</th><th>Trạng thái</th><th>Thanh toán</th><th></th></tr>${bs.map((b) => `<tr><td><a href="#/court/${b.courtId?._id}">${esc(b.courtId?.name)}</a></td><td>${dt(b.startAt)}</td><td>${tm(b.startAt)}–${tm(b.endAt)}</td><td>${money(b.totalPrice)}</td><td>${badge(b.status)}</td><td>${badge(b.paymentStatus)}</td>
  <td class="row">${['pending', 'confirmed'].includes(b.status) && b.paymentStatus === 'unpaid' ? `<button class="sm" onclick="payB('${b._id}')">Thanh toán thử</button>` : ''}${['pending', 'confirmed'].includes(b.status) ? `<button class="sm danger" onclick="cancelB('${b._id}')">Hủy</button>` : ''}</td></tr>`).join('')}</table></div><p class="muted">Thanh toán là mô phỏng, không phát sinh giao dịch thật. Chỉ hủy được trước giờ chơi ít nhất 2 giờ.</p>` : '<p class="muted">Bạn chưa có lượt đặt nào. <a href="#/">Tìm sân ngay</a></p>');
}
const cancelB = (id) => confirm('Hủy lượt đặt này?') && act(() => api(`/bookings/${id}/cancel`, { method: 'POST' }), 'Đã hủy lượt đặt');
const payB = (id) => confirm('Thanh toán MÔ PHỎNG (demo), không trừ tiền thật. Tiếp tục?') && act(() => api(`/bookings/${id}/pay`, { method: 'POST', body: { method: 'demo' } }), 'Đã ghi nhận thanh toán demo');

// ---------- Chủ sân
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

// ---------- Quản trị viên
async function admin() {
  if (!needRole('admin')) return;
  const [us, cs] = await Promise.all([api('/admin/users'), api('/admin/courts')]);
  app.innerHTML = `<h2>Quản trị hệ thống</h2><h3>Người dùng</h3><div class="tw card"><table><tr><th>Họ tên</th><th>Email</th><th>Vai trò</th><th>Trạng thái</th><th></th></tr>${us.map((u) => `<tr><td>${esc(u.fullName)}</td><td>${esc(u.email)}</td><td>${u.role}</td><td>${badge(u.status)}</td><td>${u.role !== 'admin' ? `<button class="sm sec" onclick="adminToggle('users','${u._id}')">${u.status === 'active' ? 'Khóa' : 'Mở khóa'}</button>` : ''}</td></tr>`).join('')}</table></div>
  <h3>Sân</h3><div class="tw card"><table><tr><th>Tên</th><th>Chủ sân</th><th>Giá/giờ</th><th>Trạng thái</th><th></th></tr>${cs.map((c) => `<tr><td>${esc(c.name)}</td><td>${esc(c.ownerId?.fullName)}</td><td>${money(c.pricePerHour)}</td><td>${badge(c.status)}</td><td><button class="sm sec" onclick="adminToggle('courts','${c._id}')">${c.status === 'active' ? 'Ẩn' : 'Hiện'}</button></td></tr>`).join('')}</table></div>`;
}
const adminToggle = (k, id) => act(() => api(`/admin/${k}/${id}/toggle`, { method: 'PATCH' }));

// ---------- Router (hash)
const routes = { '': home, court, login: authPage(false), register: authPage(true), my: myBookings, owner, admin, profile };
async function route() {
  const [p, id] = location.hash.replace(/^#\/?/, '').split('/');
  nav(); app.innerHTML = '<p class="muted">Đang tải…</p>';
  try { await (routes[p || ''] || (() => { app.innerHTML = '<p>Không tìm thấy trang. <a href="#/">Về trang chủ</a></p>'; }))(id); }
  catch (e) { app.innerHTML = `<div class="card err">${esc(e.message)} <a href="#/">Về trang chủ</a></div>`; }
}
addEventListener('hashchange', route); route();
