// [P4] Khung "Đánh giá" trong trang chi tiết sân: danh sách đánh giá + form gửi đánh giá (FR-13).
function renderReviews(id, reviews) {
  $('#reviews-panel').innerHTML = `<h3>Đánh giá</h3>${reviews.length ? reviews.map((r) => `<div class="rev"><b>${esc(r.userId?.fullName)}</b> · ${'⭐'.repeat(r.rating)}<br>${esc(r.comment)}</div>`).join('') : '<p class="muted">Chưa có đánh giá.</p>'}
  ${st.user?.role === 'player' ? `<form id="rf" class="form" style="margin-top:12px"><label>Điểm<select name="rating"><option>5</option><option>4</option><option>3</option><option>2</option><option>1</option></select></label><label>Nhận xét<textarea name="comment" rows="2"></textarea></label><button>Gửi đánh giá</button></form><p class="muted">Chỉ người đã hoàn thành lượt đặt tại sân này mới đánh giá được.</p>` : ''}`;
  if ($('#rf')) $('#rf').onsubmit = (e) => { e.preventDefault(); const f = Object.fromEntries(new FormData(e.target)); act(() => api(`/courts/${id}/reviews`, { method: 'POST', body: f }), 'Cảm ơn bạn đã đánh giá!'); };
}
