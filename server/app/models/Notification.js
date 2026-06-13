// mongoose model for notification

const mongoose = require('mongoose');
const Schema = mongoose.Schema;
// pagination plugin
const mongoosePaginate = require('mongoose-paginate-v2');

const NotificationSchema = new Schema({
    title: {
        type: String,
        required: true
    },
    message: {
        type: String,
        required: true
    },
    type: {
        type: String,
        enum: ['appointment','reminder','results','message'],
        default: 'message'
    },
    read: {
        type: Boolean,
        default: false
    },
    user: {
        type: Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    appointment: {
        type: Schema.Types.ObjectId,
        ref: 'Appointment',
        required: false
    }
}, { timestamps: true });

// Add pagination plugin
NotificationSchema.plugin(mongoosePaginate);


module.exports = mongoose.model('Notification', NotificationSchema);
