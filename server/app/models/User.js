// mongoose model for User
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const mongoosePaginate = require('mongoose-paginate-v2');

const userSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true
    },
    phone:{
        type: String,
        required: false,
    },
    username: {
        type: String,
        required: true,
        unique: true
    },
    email: {
        type: String,
        required: false,
    },
    blocked:{
        type:Boolean
    },
    role: {
        type: String,
        enum: ['User', 'Admin','Hospital Admin','Branch Admin','Doctor'],
        default: 'User'
    },
       password: {
        type: String,
        minlength: 6,
        required: false,
    },
    otp:{
        type: String,
        required: false,
    },
    dateOfBirth: {
        type: Date,
        required: false,
    },
    gender:{
        type: String,
        required: false,
    },
    address: {
        type: String,
        required: false,
    },
    isPasswordChanged:{
        type:Boolean,
        default:false
    }
}, {
    timestamps: true
});


// Pre-save hook to hash the password
userSchema.pre('save', async function (next) {
    if (!this.isModified('password')) {
      return next();
    }
    try {
      this.password = await bcrypt.hash(this.password, 10);
      next();
    } catch (error) {
      next(error);
    }
  });

  // Add pagination plugin
  userSchema.plugin(mongoosePaginate);

  

module.exports = mongoose.model('User', userSchema);
