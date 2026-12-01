// [P2] Trang chủ: danh sách sân + tìm kiếm + bộ lọc (FR-03, FR-04).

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
