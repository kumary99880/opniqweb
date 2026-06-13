const mongoose = require('mongoose');
const mongoosePaginate = require('mongoose-paginate-v2');
const Schema = mongoose.Schema;

const HospitalSchema = new Schema({
  name: {
    type: String,
    required: true,
    trim: true
  },
  phone: {
    type: String,
    required: true,
    trim: true
  },
  email: {
    type: String,
    required: true,
    trim: true,
    lowercase: true
  },
  website: {
    type: String,
    trim: true
  },
  user_id:{
     type: mongoose.Schema.Types.ObjectId,
     ref: 'User',
     required: true
  },

   specialty_id:[{
     type: mongoose.Schema.Types.ObjectId,
     ref: 'Specialty',
     required: true
  }],
  description: {
    type: String,
    trim: true
  },
  status: {
    type: String,
    enum: ['active', 'inactive'],
    default: 'active'
  }
}, { timestamps: true });


// virtual for user
HospitalSchema.virtual('user', {
  ref: 'User',
  localField: 'user_id',
  foreignField: '_id',
  justOne: true
});

HospitalSchema.virtual('Specialty', {
  ref: 'Specialty',
  localField: 'specialty_id',
  foreignField: '_id',
  justOne: true
});



// Add pagination plugin
HospitalSchema.plugin(mongoosePaginate);

module.exports = mongoose.model('Hospital', HospitalSchema);