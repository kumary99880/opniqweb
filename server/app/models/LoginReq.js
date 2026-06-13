// mongoose model for LoginReq

const mongoose = require('mongoose');

const LoginReqSchema = new mongoose.Schema({
    phone: {
        type: String,
        required: true
    },
    otp: {
        type: String,
        required: true
    }
},{
    timestamps: true
});

module.exports = mongoose.model('LoginReq', LoginReqSchema);