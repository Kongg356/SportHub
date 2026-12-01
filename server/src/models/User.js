const { Schema, model } = require('mongoose');

module.exports = model('User', new Schema({
  fullName: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  passwordHash: { type: String, required: true },
  phone: String,
  role: { type: String, enum: ['player', 'owner', 'admin'], default: 'player' },
  status: { type: String, enum: ['active', 'locked'], default: 'active' },
}, { timestamps: true }));
