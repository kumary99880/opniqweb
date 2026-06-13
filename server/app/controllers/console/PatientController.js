const Branch = require("../../models/Branch");
const Hospital = require("../../models/Hospital");
const Patient = require("../../models/Patient");

// Get all doctors for the hospital
exports.index = async (req, res) => {
  try {

    const hospitals = await Hospital.findOne({ user_id: req.user._id })

    if (!hospitals) {
      res.status(400).json({
        success: false,
        message: error.message
      })
    }

    // Step 2: Find all branches of this hospital
    const branches = await Branch.find({ hospital_id: hospitals._id }).select('_id');
    
    const branchIds = branches.map(branch => branch._id);

   

    const options = {
      page: parseInt(req.query.page, 10) || 1,
      limit: parseInt(req.query.limit, 10) || 10,
      sort: { createdAt: -1 },
      lean: true,
      populate: [
        { path: 'branch', select: 'name city state' }
      ]
    };


    const query = {
      branch: { $in: branchIds } // ✅ Only patients from hospital’s branches
    };


    if (req.query.status && ['active', 'inactive', 'suspended'].includes(req.query.status)) {
      query.status = req.query.status;
    }

    if (req.query.gender && ['male', 'female', 'other'].includes(req.query.gender)) {
      query.gender = req.query.gender;
    }



    if (req.query.search) {
      query.$or = [
        { name: { $regex: req.query.search, $options: 'i' } },
        { phone: { $regex: req.query.search, $options: 'i' } },
        { location: { $regex: req.query.search, $options: 'i' } }
      ];
    }


    if (req.query.specialization) {
      query.specialization = { $regex: req.query.specialization, $options: 'i' };
    }

    const result = await Patient.paginate(query, options);

    res.status(200).json({
      success: true,
      data: result
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};


exports.store = async (req, res) => {
  try {
    const patient = new Patient();

    patient.name = req.body.name
    patient.age = req.body.age
    patient.gender = req.body.gender
    patient.location = req.body.location
    patient.branch = req.body.branch
    patient.phone = req.body.phone



    await patient.save()

    res.status(201).json({
      success: true,
      message: "Patient is create successfully!",
      data: patient
    })

  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    })
  }
}

exports.show = async (req, res) => {
  try {
    const patient = await Patient.findById(req.params.id)

    if (!patient) {
      res.status(400).json({
        success: false,
        message: error.message
      })
    }

    res.status(200).json({
      success: true,
      data: patient
    })

  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    })
  }
}

exports.update = async (req, res) => {
  try {
    const patient = await Patient.findByIdAndUpdate(req.params.id,
      req.body
      ,
      {
        new: true,
        runValidators: true
      }
    )

    if (!patient) {
      return res.status(404).json({
        success: false,
        message: "Patient not found",
      });
    }

    res.status(200).json({
      success: true,
      message: "Patient updated successfully",
      data: patient,
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    })
  }
}

exports.delete = async (req, res) => {
  try {
    const deletedPatient = await Patient.findByIdAndDelete(req.params.id);

    if (!deletedPatient) {
      return res.status(404).json({
        success: false,
        message: "Patient not found"
      });
    }

    res.status(200).json({
      success: true,
      message: "Patient deleted successfully"
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};
