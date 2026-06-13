// mongoose model for Patient

const mongoose = require('mongoose');
const mongoosePaginate = require('mongoose-paginate-v2');

const PatientSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
        trim: true
    },
    age: {
        type: Number,
        required: true
    },
    gender: {
        type: String,
        required: true,
        trim: true
    },
    location: {
        type: String,
        required: true,
        trim: true
    },
    phone: {
        type: String,
        required: true,
        trim: true
    },
    branch:{
        type:mongoose.Schema.Types.ObjectId,
        ref:'Branch'
    }
   
},{
    timestamps: true
})


PatientSchema.plugin(mongoosePaginate)
module.exports = mongoose.model('Patient', PatientSchema);