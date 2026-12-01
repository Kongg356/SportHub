// [P2] Trang chi tiết sân: thông tin sân (FR-05). Khung trang gắn 2 thành phần của người khác:
//   #booking-panel -> renderBookingPanel() [P3]      #reviews-panel -> renderReviews() [P4]
async function court(id) {
  const c = await api('/courts/' + id);
  app.innerHTML = `<a href="#/">← Danh sách sân</a><div class="detail"><div class="card"><div class="ph" style="height:200px">${c.image ? `<img src="${esc(c.image)}" alt="" onerror="this.remove()">` : c.typeId?.icon || '🏟️'}</div>
  <h2>${esc(c.name)}</h2><p class="muted">${esc(c.typeId?.name)} · 📍 ${esc(c.address)}, ${esc(c.district)}</p>
  <p><b>${money(c.pricePerHour)}</b>/giờ${c.peakPrice ? ` · giờ cao điểm từ ${c.peakFrom}h: <b>${money(c.peakPrice)}</b>/giờ` : ''}</p><p>🕒 Mở cửa ${c.openHour}h – ${c.closeHour}h · ⭐ ${c.ratingCount ? `${c.ratingAvg.toFixed(1)} (${c.ratingCount})` : 'Chưa có đánh giá'}</p>
  <div class="tags">${(c.facilities || []).map((f) => `<span>${esc(f)}</span>`).join('')}</div></div>
  <aside class="card" id="booking-panel"></aside></div>
  <section class="card" id="reviews-panel" style="margin-top:20px"></section>`;
  renderBookingPanel(id);
  renderReviews(id, c.reviews);
}
