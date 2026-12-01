const { Schema } = require('mongoose');

// Helper khai báo khóa ngoại (ObjectId bắt buộc) dùng chung cho các model.
module.exports = (r) => ({ type: Schema.Types.ObjectId, ref: r, required: true });
