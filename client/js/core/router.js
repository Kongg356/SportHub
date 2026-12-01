// [P1] Bảng route (hash) — thêm trang mới thì khai báo ở đây. File này nạp SAU CÙNG.

const routes = { '': home, court, login: authPage(false), register: authPage(true), my: myBookings, owner, admin, profile };
async function route() {
  const [p, id] = location.hash.replace(/^#\/?/, '').split('/');
  nav(); app.innerHTML = '<p class="muted">Đang tải…</p>';
  try { await (routes[p || ''] || (() => { app.innerHTML = '<p>Không tìm thấy trang. <a href="#/">Về trang chủ</a></p>'; }))(id); }
  catch (e) { app.innerHTML = `<div class="card err">${esc(e.message)} <a href="#/">Về trang chủ</a></div>`; }
}
addEventListener('hashchange', route); route();
