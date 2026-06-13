const Doctor = require("../../models/Doctor");
const Branch = require("../../models/Branch");

exports.index = async (req, res) => {
  try {

    const hospitals = await Branch.find({});

   const doctors = await Doctor.find({branch_id:hospitals._id})


    res.status(200).json({
      success: true,
      data: doctors
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};


exports.show = async (req, res) => {
  try {
    const doctor = await Doctor.findById(req.params.id)
      .populate('branch_id', 'name address city state pinCode')
      .populate('hospital_id', 'name email phone');

    if (!doctor) {
      res.status(400).json({
        success: false,
        message: error.message
      })
    }

    if(req.profileImage){
      doctor.profileImage = getS3Url(doctor.profileImage)
    }


    

    res.status(200).json({
      success: true,
      data: doctor
    })

  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    })
  }
}