// [P1] Trang đăng nhập / đăng ký (FR-01) và hồ sơ cá nhân (FR-02).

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
