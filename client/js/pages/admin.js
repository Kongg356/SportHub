// [P5] Quản trị viên: khóa/mở khóa người dùng, ẩn/hiện sân (FR-14).

async function admin() {
  if (!needRole('admin')) return;
  const [us, cs] = await Promise.all([api('/admin/users'), api('/admin/courts')]);
  app.innerHTML = `<h2>Quản trị hệ thống</h2><h3>Người dùng</h3><div class="tw card"><table><tr><th>Họ tên</th><th>Email</th><th>Vai trò</th><th>Trạng thái</th><th></th></tr>${us.map((u) => `<tr><td>${esc(u.fullName)}</td><td>${esc(u.email)}</td><td>${u.role}</td><td>${badge(u.status)}</td><td>${u.role !== 'admin' ? `<button class="sm sec" onclick="adminToggle('users','${u._id}')">${u.status === 'active' ? 'Khóa' : 'Mở khóa'}</button>` : ''}</td></tr>`).join('')}</table></div>
  <h3>Sân</h3><div class="tw card"><table><tr><th>Tên</th><th>Chủ sân</th><th>Giá/giờ</th><th>Trạng thái</th><th></th></tr>${cs.map((c) => `<tr><td>${esc(c.name)}</td><td>${esc(c.ownerId?.fullName)}</td><td>${money(c.pricePerHour)}</td><td>${badge(c.status)}</td><td><button class="sm sec" onclick="adminToggle('courts','${c._id}')">${c.status === 'active' ? 'Ẩn' : 'Hiện'}</button></td></tr>`).join('')}</table></div>`;
}
const adminToggle = (k, id) => act(() => api(`/admin/${k}/${id}/toggle`, { method: 'PATCH' }));
