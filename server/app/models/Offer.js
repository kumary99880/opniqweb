const mongoose = require('mongoose');
const mongoosePaginate = require('mongoose-paginate-v2');


const offerSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Title is required'],
    trim: true,
    maxlength: [200, 'Title cannot exceed 200 characters']
  },
  image: {
    type: String,
    required: [true, 'Image is required'],
    trim: true
  },
  description: {
    type: String,
    required: [true, 'Description is required'],
    trim: true,
    maxlength: [1000, 'Description cannot exceed 1000 characters']
  },
  valid_till: {
    type: Date,
    required: [true, 'Valid till date is required'],
    validate: {
      validator: function(value) {
        return value > new Date();
      },
      message: 'Valid till date must be in the future'
    }
  },
  hospital: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Hospital',
    required: [true, 'Hospital is required']
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  status: {
    type: String,
    enum: ['active', 'inactive', 'expired'],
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
});

// Index for better query performance
offerSchema.index({ hospital: 1, status: 1 });
offerSchema.index({ valid_till: 1 });
offerSchema.plugin(mongoosePaginate);



// Virtual to check if offer is expired
offerSchema.virtual('isExpired').get(function() {
  return new Date() > this.valid_till;
});

// Pre-save middleware to update the updatedAt field
offerSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  
  // Auto-expire offers that are past their valid_till date
  if (new Date() > this.valid_till && this.status === 'active') {
    this.status = 'expired';
  }
  
  next();
});

// Static method to find active offers
offerSchema.statics.findActive = function() {
  return this.find({
    status: 'active',
    valid_till: { $gt: new Date() }
  });
};

// Instance method to check if offer is still valid
offerSchema.methods.isValid = function() {
  return this.status === 'active' && new Date() <= this.valid_till;
};

module.exports = mongoose.model('Offer', offerSchema);