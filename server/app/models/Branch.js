// mongoose model for Branch
const mongoose = require('mongoose');
const mongoosePaginate = require('mongoose-paginate-v2');
const Schema = mongoose.Schema;

const BranchSchema = new Schema({
  name: {
    type: String,
    required: true
  },
  address: {
    type: String,
    required: true
  },
  city: {
    type: String,
    required: true
  },
  state: {
    type: String,
    required: true
  },
  pinCode: {
    type: String,
    required: true
  },
  contact: {
    type: String,
    required: true
  },
  latitude: {
    type: Number,
    required: false,
    min: -90,
    max: 90
  },
  longitude: {
    type: Number,
    required: false,
    min: -180,
    max: 180
  },


  homeService: {
    type: Boolean,
    default: false
  },
  serviceRadius: {
    type: Number,
    required: false,
    min: 1,
    max: 100
  },
  status: {
    type: String,
    enum: ['active', 'inactive'],
    default: 'active'
  },
  hospital_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Hospital',
    required: true
  },
  specialty_id: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Specialty',
    required: true
  }],
  user_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  }
}, { timestamps: true });


BranchSchema.virtual('hospitalInfo', {
  ref: 'Hospital',
  localField: 'hospital_id',
  foreignField: '_id',
  justOne: true
})


BranchSchema.virtual('speciltyInfo', {
  ref: 'Specialty',
  localField: 'specialty_id',
  foreignField: '_id',
  justOne: true
})


BranchSchema.plugin(mongoosePaginate);

module.exports = mongoose.model('Branch', BranchSchema);
