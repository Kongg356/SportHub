// Điểm xuất khẩu duy nhất của các model — nơi khác chỉ cần require('../models').
module.exports = {
  User: require('./User'),
  CourtType: require('./CourtType'),
  Court: require('./Court'),
  Booking: require('./Booking'),
  Payment: require('./Payment'),
  Review: require('./Review'),
};
