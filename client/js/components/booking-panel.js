// [P3] Khung "Đặt sân" trong trang chi tiết sân: chọn ngày, xem giờ trống, chọn giờ liền nhau, gửi yêu cầu (FR-06, FR-07).
function renderBookingPanel(id) {
  let date = today(), sel = [], av;
  $('#booking-panel').innerHTML = `<h3>Đặt sân</h3><input type="date" id="d" min="${today()}" value="${date}"><div id="slots"><p class="muted">Đang tải lịch…</p></div><p id="sum" class="muted"></p><button id="go" disabled>Gửi yêu cầu đặt sân</button>`;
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
  loadSlots();
}
