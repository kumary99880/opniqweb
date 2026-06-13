const mongoose = require('mongoose');
const mongoosePaginate = require('mongoose-paginate-v2');
const Schema = mongoose.Schema;

const SpecialtySchema = new Schema({
  name: {
    type: String,
    required: true,
    trim: true,
    // unique: true
  },
  description: {
    type: String,
    trim: true
  },
  iconName: {
    type: String,
    trim: true
  },
  status: {
    type: String,
    enum: ['active', 'inactive'],
    default: 'active'
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
}, { timestamps: true });

// Add pagination plugin
SpecialtySchema.plugin(mongoosePaginate);

module.exports = mongoose.model('Specialty', SpecialtySchema);