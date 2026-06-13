const { Type } = require('@aws-sdk/client-s3');
const mongoose = require('mongoose');
const mongoosePaginate = require('mongoose-paginate-v2');
const Schema = mongoose.Schema;

const AppointmentSchema = new Schema({
  patient_id: {
    type: Schema.Types.ObjectId,
    ref: 'Patient',
    required: true
  },
  user_id: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },

  hospital: {
    type: Schema.Types.ObjectId,
    ref: 'Hospital',
    // required: true
  },
preferHospital:{
  type:String,
  
},
preferDoctor:{
  type:String,
  
},
  branch: {
    type: Schema.Types.ObjectId,
    ref: 'Branch',
    // required: true
  },
  appointmentDateTime: {
    type: Date,
    required: true
  },
  appointmentTime: { type: String, required: true },

  doctor: {
    type: Schema.Types.ObjectId,
    ref: 'Doctor',
    // required: true
  },

  reason: {
    type: String,
    required: true,
    trim: true
  },
  notes: {
    type: String,
    trim: true
  },
  status: {
    type: String,
    enum: ['scheduled', 'completed', 'cancelled', 'no-show','processing'],
    default: 'processing'
  },
 

  createdBy: {
    type: Schema.Types.ObjectId,
    ref: 'User'
  }
}, { timestamps: true });
  
// Add pagination plugin
AppointmentSchema.plugin(mongoosePaginate);

AppointmentSchema.index({ doctor: 1, appointmentDateTime: 1 }, { unique: true });


// virtual for patient
AppointmentSchema.virtual('patient', {
  ref: 'Patient',
  localField: 'patient_id',
  foreignField: '_id',
  justOne: true
});

AppointmentSchema.virtual('doctorId', {
  ref: 'Doctor',
  localField: 'doctor',
  foreignField: '_id',
  justOne: true
});

AppointmentSchema.virtual('branchInfo', {
  ref: 'Branch',
  localField: 'branch',
  foreignField: '_id',
  justOne: true
});


module.exports = mongoose.model('Appointment', AppointmentSchema);