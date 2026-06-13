// mongoose model for LoginActivity

const mongoose = require('mongoose');

const LoginActivitySchema = new mongoose.Schema({
    user_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    ip_address: {
        type: String,
        required: false
    }
},{
    timestamps: true
})

LoginActivitySchema.index({ user_id: 1 });
LoginActivitySchema.index({ createdAt: 1 });
LoginActivitySchema.index({ user_id: 1, createdAt: -1 });


module.exports = mongoose.model('LoginActivity', LoginActivitySchema);