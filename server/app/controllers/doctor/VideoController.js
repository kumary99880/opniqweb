const { uploadToS3, getS3Url } = require("../../../config/s3upload");
const Doctor = require("../../models/Doctor");
const Video = require("../../models/Video");
const moment = require('moment')


exports.index = async (req, res) => {
  try {

    const page = parseInt(req.query.page) || 1;
    const limit = Math.min(parseInt(req.query.limit) || 10);

    const doctor = await Doctor.find({user_id:req.user.id})


    const query = {isPublic:true,_id:doctor}
    if(req.query.search){
      query.title = {$regex:req.query.search, $options:'i'}
    }
    
    if(req.query.category){
      query.category = req.query.category
    }

    if(req.query.visibility){
      query.isPublic = req.query.visibility
    }

    const options = {
      page,
      limit,
      sort: { createdAt: -1 },
      lean: true
    };

    const videos = await Video.paginate(query, options)


    if (videos) {
      for (const video of videos.docs) {

        if (video.thumbnail)
          video.thumbnail = getS3Url(video.thumbnail);

   

  

        if (video.video)
          video.video = getS3Url(video.video);

        video.createdAt = moment(video.createdAt).format('DD/MM/YYYY');
  
      }

      return res.json({
        success: true,
        data: videos
      });
    }
    else {
      return res.json({
        success: false,
        message: "No advertisements found"
      })
    }
  }
  catch (error) {
    console.log(error)
    res.status(500).json({
      status: false,
      message: "Internal server error",
      error: error.message
    })
  }
}

exports.store = async (req, res) => {
  try {
    const video = new Video({
      title: req.body.title,
      description: req.body.description,
      category: req.body.category,
      tags: req.body.tags,
    //   duration: req.body.duration,
      uploadedBy: req.user ? req.user._id : null,
    });

    try {
      
      if (req.files?.thumbnail?.[0]) {
        video.thumbnail = await uploadToS3(req,req.files.thumbnail[0], 'thumbnails');
      }

    
      if (req.files?.video?.[0]) {
        video.video = await uploadToS3(req,req.files.video[0], 'videos');
      }
    } catch (uploadErr) {
      console.error('Error uploading media:', uploadErr);
      return res.status(500).json({
        success: false,
        message: 'Media upload failed',
        error: uploadErr.message,
      });
    }

    // Save to MongoDB
    await video.save();

    return res.status(201).json({
      success: true,
      message: 'Video created successfully',
      data: video,
    });

  } catch (error) {
    console.error('Error creating video:', error.stack || error);
    return res.status(500).json({
      success: false,
      message: error.message,
     
    });
  }
};


exports.show = async(req,res)=>{
    try {
        const video = await Video.findById(req.params.id)

        res.status(200).json({
            success:true,
            data:video
        })
        
    } catch (error) {
        res.status(500).json({
            success:false,
            message:error.message
        })
    }
}


exports.update = async (req, res) => {
  try {
    const videoId = req.params.id; 
    const video = await Video.findById(videoId);

    if (!video) {
      return res.status(404).json({
        success: false,
        message: "Video not found",
      });
    }

   
    video.title = req.body.title || video.title;
    video.description = req.body.description || video.description;
    video.category = req.body.category || video.category;
    video.tags = req.body.tags || video.tags;
   

    try {
  
      if (req.files?.thumbnail?.[0]) {
        video.thumbnail = await uploadToS3(req,req.files.thumbnail[0], "thumbnails");
      }

     
      if (req.files?.video?.[0]) {
        video.video = await uploadToS3(req,req.files.video[0], "videos");
      }
    } catch (uploadErr) {
      console.error("Error uploading media:", uploadErr);
      return res.status(500).json({
        success: false,
        message: "Media upload failed",
        error: uploadErr.message,
      });
    }

   
    await video.save();

    return res.status(200).json({
      success: true,
      message: "Video updated successfully",
      data: video,
    });
  } catch (error) {
    console.error("Error updating video:", error.stack || error);
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

exports.visibilty = async(req,res)=>{
  try {
   

    const video = await Video.findById(req.params.id);
    video.isPublic = req.body.isPublic

    await video.save();

    res.status(200).json({
      success:true,
      message:"Visibilty is Update successfully "
    })
    
  } catch (error) {
    res.status(500).json({
      success:false,
      message:error.message
    })
  }
}

exports.Likes = async(req,res)=>{
  try {
    const video = await Video.findByIdAndUpdate(req.params.id)
    video.likes = req.body.likes

    await video.save();

    res.status(200).json({
      success:true,
      message:'Video is Likes'
    })
    
  } catch (error) {
    res.status(500).json({
      success:false,
      message:error.message
    })
  }
}


exports.delete = async(req,res)=>{
  try {
    await Video.findByIdAndDelete(req.params.id)

    res.status(200).json({
      success:true,
      message:"Video delete is successfully"
    })
    
  } catch (error) {
    res.status(500).json({
      success:false,
      message:error.message
    })
  }
}
