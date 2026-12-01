// [P1] Phiên đăng nhập (token + user trong localStorage) và hàm gọi API /api/*.

const st = { user: JSON.parse(localStorage.getItem('user') || 'null'), token: localStorage.getItem('token') };

async function api(path, { method = 'GET', body } = {}) {
  const r = await fetch('/api' + path, { method, headers: { 'Content-Type': 'application/json', ...(st.token && { Authorization: 'Bearer ' + st.token }) }, body: body && JSON.stringify(body) });
  const d = await r.json().catch(() => ({}));
  if (r.status === 401 && st.token) { setSession(null); location.hash = '#/login'; }
  if (!r.ok) throw new Error(d.message || 'Có lỗi xảy ra, vui lòng thử lại');
  return d;
}

function setSession(d) {
  st.user = d?.user || null; st.token = d?.token || null;
  if (st.user) { localStorage.setItem('user', JSON.stringify(st.user)); localStorage.setItem('token', st.token); }
  else { localStorage.removeItem('user'); localStorage.removeItem('token'); }
}
function logout() { setSession(null); location.hash = '#/'; route(); }
