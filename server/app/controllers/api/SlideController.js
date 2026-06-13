const { getS3Url } = require("../../../config/s3upload");
const Slide = require("../../models/Slide")

exports.index=async (req,res)=>{
    try {
        const slides=await Slide.find().lean()
        for(let slide of slides){
            slide.image = getS3Url(slide.image);
        }
        res.status(200).json({
            success:true,
            data:slides
        })
    } catch (error) {
        res.status(500).json({
            success:false,
            message:'Server error',
            error:error.message
        })
    }
}