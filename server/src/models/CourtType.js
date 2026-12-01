const { Schema, model } = require('mongoose');

module.exports = model('CourtType', new Schema({
  name: { type: String, required: true, unique: true }, icon: String,
}));
