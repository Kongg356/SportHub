// [P4] Thanh toán MÔ PHỎNG (FR-12) — được gọi từ nút trong trang "Lịch đặt của tôi".

const payB = (id) => confirm('Thanh toán MÔ PHỎNG (demo), không trừ tiền thật. Tiếp tục?') && act(() => api(`/bookings/${id}/pay`, { method: 'POST', body: { method: 'demo' } }), 'Đã ghi nhận thanh toán demo');
