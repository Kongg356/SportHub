// Gom tất cả router. Mỗi file *.routes.js do một người phụ trách (xem PHAN_CONG.md).
const router = require('express').Router();

router.use(require('./auth.routes'));
router.use(require('./court.routes'));
router.use(require('./booking.routes'));
router.use(require('./payment.routes'));
router.use(require('./review.routes'));
router.use(require('./owner.routes'));
router.use(require('./admin.routes'));

module.exports = router;
