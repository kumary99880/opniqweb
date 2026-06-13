const mongoose = require('mongoose');
const mongoosePaginate = require('mongoose-paginate-v2');
const Schema = mongoose.Schema;

const SlotSchema = new Schema({
  from: {
    type: String,
    required: true,
    validate: {
      validator: v => /^([01]?[0-9]|2[0-3]):[0-5][0-9]$/.test(v),
      message: 'Time must be in HH:MM format'
    }
  },
  to: {
    type: String,
    required: true,
    validate: {
      validator: v => /^([01]?[0-9]|2[0-3]):[0-5][0-9]$/.test(v),
      message: 'Time must be in HH:MM format'
    }
  },
   isBooked:{type:Boolean, default:false},
}, { _id: false });

const DaySlotSchema = new Schema({
  isActive: { type: Boolean, default: false },
  from: { type: String, default: "" },
  to: { type: String, default: "" },
  interval: { type: Number, default: 0 },
  date:{type:Date,default: null},
  slots: { type: [SlotSchema], default: [] }
}, { _id: false });


// Add near weeklySlots in your existing DoctorSchema file
const LeaveDateSchema = new mongoose.Schema({
  _id: { type: mongoose.Schema.Types.ObjectId, auto: true },
  date: { type: String, required: true }, // "YYYY-MM-DD"
  isFullDay: { type: Boolean, default: true },
  from: { type: String, default: "" }, // "HH:MM"
  to: { type: String, default: "" },   // "HH:MM"
  reason: { type: String, default: "" },
  isLeaved: {type:Boolean , default:false},
  createdAt: { type: Date, default: Date.now }
}, { _id: true });

const LeaveRangeSchema = new mongoose.Schema({
  _id: { type: mongoose.Schema.Types.ObjectId, auto: true },
  start: { type: String, required: true }, // "YYYY-MM-DD"
  end: { type: String, required: true },   // "YYYY-MM-DD"
  reason: { type: String, default: "" },
  createdAt: { type: Date, default: Date.now }
}, { _id: true });

// optional weekly leave pattern (eg weekly day off)
const WeeklyLeaveSchema = new mongoose.Schema({
  monday: { type: Boolean, default: false },
  tuesday: { type: Boolean, default: false },
  wednesday: { type: Boolean, default: false },
  thursday: { type: Boolean, default: false },
  friday: { type: Boolean, default: false },
  saturday: { type: Boolean, default: false },
  sunday: { type: Boolean, default: false }
}, { _id: false });

const DoctorSchema = new Schema({
  name: {
    type: String,
    required: true,
    trim: true
  },
  email: {
    type: String,
    required: true,
    trim: true,
    lowercase: true,
    unique: true
  },
  phone: {
    type: String,
    required: true,
    trim: true
  },
  specialization: {
    type: String,
    required: true,
    trim: true
  },
  qualification: {
    type: String,
    required: true,
    trim: true
  },
  experience: {
    type: Number,
    required: true,
    min: 0
  },
  licenseNumber: {
    type: String,
    required: true,
    trim: true,
    // unique: true
  },
  address: {
    type: String,
    required: true,
    trim: true
  },
  city: {
    type: String,
    required: false,
    trim: true
  },
  state: {
    type: String,
    required: false,
    trim: true
  },
  pinCode: {
    type: String,
    required: false,
    trim: true
  },
  dateOfBirth: {
    type: Date,
    required: true
  },
  gender: {
    type: String,
    enum: ['male', 'female', 'other'],
    required: true
  },
  consultationFee: {
    type: Number,
    required: true,
    min: 0
  },



  weeklySlots: {
    monday: { type: DaySlotSchema, default: {} },
    tuesday: { type: DaySlotSchema, default: {} },
    wednesday: { type: DaySlotSchema, default: {} },
    thursday: { type: DaySlotSchema, default: {} },
    friday: { type: DaySlotSchema, default: {} },
    saturday: { type: DaySlotSchema, default: {} },
    sunday: { type: DaySlotSchema, default: {} }
  },

  hospital_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Hospital',
    required: true
  },
  branch_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Branch',
    required: true
  },
  user_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },

  status: {
    type: String,
    enum: ['active', 'inactive', 'suspended'],
    default: 'active'
  },
  profileImage: {
    type: String,
    trim: true
  },
  bio: {
    type: String,
    trim: true,
    maxlength: 500
  },
  // Social media links (optional)
  facebook: {
    type: String,
    trim: true
  },
  instagram: {
    type: String,
    trim: true
  },
  youtube: {
    type: String,
    trim: true
  },
  linkedin: {
    type: String,
    trim: true
  }
}, { timestamps: true });

// Virtual for hospital
DoctorSchema.virtual('hospital', {
  ref: 'Hospital',
  localField: 'hospital_id',
  foreignField: '_id',
  justOne: true
});

// Virtual for branch
DoctorSchema.virtual('branch', {
  ref: 'Branch',
  localField: 'branch_id',
  foreignField: '_id',
  justOne: true
});

// virtual for user
DoctorSchema.virtual('user', {
  ref: 'User',
  localField: 'user_id',
  foreignField: '_id',
  justOne: true
});


DoctorSchema.virtual('apponitment', {
  ref: 'Appointment',
  localField: '_id',
  foreignField: 'doctor',
  justOne: true
});
// add into DoctorSchema
DoctorSchema.add({
  leaveDates: { type: [LeaveDateSchema], default: [] },
  leaveRanges: { type: [LeaveRangeSchema], default: [] },
  weeklyLeave: { type: WeeklyLeaveSchema, default: () => ({}) }
});

// Index for better query performance
DoctorSchema.index({ hospital_id: 1, branch_id: 1 });

DoctorSchema.index({ specialization: 1 });
DoctorSchema.index({ user_id: 1 });

// Add pagination plugin
DoctorSchema.plugin(mongoosePaginate);

module.exports = mongoose.model('Doctor', DoctorSchema);






