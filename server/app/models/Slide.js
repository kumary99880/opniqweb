// mongoose model for Slide

const mongoose = require('mongoose');
const mongoosePaginate = require('mongoose-paginate-v2');

const slideSchema = new mongoose.Schema({
    title: {
        type: String,
        required: true
    },
    image: {
        type: String,
        required: true
    },
 
    status: {
        type: String,
        enum: ['active', 'inactive'],
        default: 'active'
    }
}, { timestamps: true });

slideSchema.plugin(mongoosePaginate);

const Slide = mongoose.model('Slide', slideSchema);
// Add pagination plugin


module.exports = Slide;