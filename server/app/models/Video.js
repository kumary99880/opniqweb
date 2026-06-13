const mongoose = require('mongoose');

const mongoosePaginate = require('mongoose-paginate-v2')

const videoSchema = new mongoose.Schema({
    title: {
        type: String,
        required: true,
        trim: true
    },
    description: {  
        type: String,
        required: false,
        trim: true
    },
    video: {
        type: String, 
        required: false
    },
    thumbnail: {
        type: String, 
        required: false
    },
    category: {
        type: String, 
        required: false
    },
    tags: [{
        type: String
    }],
    duration: {
        type: Number, 
        required: false
    },
    uploadedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User', 
        required: false
    },
    isPublic: {
        type: Boolean,
        default: true
    },
    views: {
        type: Number,
        default: 0
    },
    likes: {
        type: Number,
        default: 0
    },
   
},{timestamps:true});

videoSchema.plugin(mongoosePaginate)

// optional: automatically update updatedAt
videoSchema.pre('save', function(next) {
    this.updatedAt = Date.now();
    next();
});

module.exports = mongoose.model('Video', videoSchema);
