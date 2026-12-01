// [P1] Thông báo (toast) và act(): chạy thao tác -> báo kết quả -> vẽ lại trang.

function toast(m, err) { const e = document.createElement('div'); e.textContent = m; if (err) e.className = 'e'; $('#toast').append(e); setTimeout(() => e.remove(), 3500); }
const act = async (fn, ok) => { try { await fn(); if (ok) toast(ok); route(); } catch (e) { toast(e.message, 1); } };
