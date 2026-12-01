// Sân: danh sách, lọc, chi tiết (FR-03..05)
const router = require('express').Router();
const { CourtType, Court, Review } = require('../models');
const { w, bad } = require('../utils/http');

router.get('/courts/types', w(async (req, res) => res.json(await CourtType.find().sort('name'))));
router.get('/courts', w(async (req, res) => {
  const { q, typeId, district, minPrice, maxPrice, sort } = req.query;
  const f = { status: 'active' };
  const rx = (s) => new RegExp(String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
  if (q) f.name = rx(q);
  if (district) f.district = rx(district);
  if (typeId) f.typeId = typeId;
  if (minPrice || maxPrice) f.pricePerHour = { ...(minPrice && { $gte: +minPrice }), ...(maxPrice && { $lte: +maxPrice }) };
  const s = { price_asc: { pricePerHour: 1 }, price_desc: { pricePerHour: -1 }, rating: { ratingAvg: -1 } }[sort] || { createdAt: -1 };
  res.json(await Court.find(f).sort(s).populate('typeId', 'name icon'));
}));
router.get('/courts/:id', w(async (req, res) => {
  const c = await Court.findById(req.params.id).populate('typeId', 'name icon');
  if (!c || c.status !== 'active') return bad(res, 'Không tìm thấy sân', 404);
  const reviews = await Review.find({ courtId: c._id }).sort('-createdAt').limit(20).populate('userId', 'fullName');
  res.json({ ...c.toObject(), reviews });
}));

module.exports = router;
