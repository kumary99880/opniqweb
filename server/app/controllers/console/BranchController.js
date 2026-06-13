const Branch = require("../../models/Branch");
const Hospital = require("../../models/Hospital");
const Patient = require("../../models/Patient");
const User = require("../../models/User");

exports.index = async (req, res) => {
  try {
    const { page = 1, limit = 10, hospital } = req.query;
    // Get hospital from authenticated user
    const hospitals = await Hospital.findOne({ user_id: req.user._id });
    if (!hospitals) {
      return res.status(404).json({ success: false, message: 'Hospital not found' });
    }

   


    // Build query
    const query = { hospital_id: hospitals._id };

    if(req.query.patient){
      query.branch = req.query.patient
    }

   
    

     if (req.query.search) {
      query.name = req.query.search;
      query.contact = req.query.search;
      query.location = req.query.search;
    }

    // Set pagination options 
    const options = {
      page: parseInt(page, 10),
      limit: parseInt(limit, 10),
      sort: { createdAt: -1 },
      populate: [
        {
          path: 'hospital_id',
          select: 'name'
        },
        {
          path: 'user_id',
          select: 'username name role'
        }
      ]
    };

    // Execute query with pagination
    const branches = await Branch.paginate(query, options);

    return res.json({
      success: true,
      data: branches
    });
  } catch (error) {
    console.error('Error fetching branches:', error);
    return res.status(500).json({
      success: false,
      message: 'Error fetching branches',
      error: error.message
    });
  }
};


exports.show = async(req,res)=>{
  try {
    const branch = await Branch.findById(req.params.id)
    .populate('hospital_id')

    if(!branch){
      res.status(400).json({
        success:false,
        message:"branch not found"
      })
    }

    res.status(200).json({
      success:true,
      data:branch
    })
    
  } catch (error) {
    res.status(500).json({
      success:false,
      message:error.message
    })
  }
}

exports.patientShowByBranchId = async(req,res)=>{
  try {

     const { page = 1, limit = 10 } = req.query; 

    const options = {
      page: parseInt(page),
      limit: parseInt(limit),
      sort: { createdAt: -1 },
    };

     const patients = await Patient.paginate({ branch: req.params.id }, options);



    res.status(200).json({
      success:true,
      data:patients
    })
    
  } catch (error) {
    res.status(500).json({
      success:false,
      message:error.message
    })
  }
}



exports.show = async (req, res) => {
  try {
    const branch = await Branch.findById(req.params.id)
      .populate([
        { path: 'hospital_id', select: 'name' },
        { path: 'user_id', select: 'username name role' }
      ]);

    if (!branch) {
      return res.status(404).json({
        success: false,
        message: 'Branch not found'
      });
    }

    return res.json({
      success: true,
      data: branch
    });
  } catch (error) {
    console.error('Error fetching branch:', error);
    return res.status(500).json({
      success: false,
      message: 'Error fetching branch',
      error: error.message
    });
  }
};

