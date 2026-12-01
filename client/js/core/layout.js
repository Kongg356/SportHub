// [P1] Thanh điều hướng theo vai trò + bảo vệ trang theo vai trò (needRole).

function nav() {
  const u = st.user;
  $('#nav').innerHTML = `<a class="logo" href="#/">⚽ SportHub</a><nav><a href="#/">Trang chủ</a>` + (u
    ? `${u.role === 'player' ? '<a href="#/my">Lịch đặt của tôi</a>' : ''}${u.role === 'owner' ? '<a href="#/owner">Quản lý sân</a>' : ''}${u.role === 'admin' ? '<a href="#/admin">Quản trị</a>' : ''}<a href="#/profile">👤 ${esc(u.fullName)}</a><a href="#/" onclick="logout();return false">Đăng xuất</a>`
    : '<a href="#/login">Đăng nhập</a><a class="btn" href="#/register">Đăng ký</a>') + '</nav>';
}
const needRole = (...r) => { if (!st.user) { location.hash = '#/login'; return false; } if (!r.includes(st.user.role)) throw new Error('Bạn không có quyền truy cập trang này'); return true; };
