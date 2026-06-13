const Branch = require("../../models/Branch");
const Patient = require("../../models/Patient");

// Get all doctors for the hospital
exports.index = async (req, res) => {
  try {

    const query = {};

    if (req.query.status && ['active', 'inactive', 'suspended'].includes(req.query.status)) {
      query.status = req.query.status;
    }

    if (req.query.search) {
      query.$or = [
        { name: { $regex: req.query.search, $options: 'i' } },
        { email: { $regex: req.query.search, $options: 'i' } },
        { specialization: { $regex: req.query.search, $options: 'i' } }
      ];
    }


    if (req.query.specialization) {
      query.specialization = { $regex: req.query.specialization, $options: 'i' };
    }


    const options = {
      page: parseInt(req.query.page, 10) || 1,
      limit: parseInt(req.query.limit, 10) || 10,
      sort: { createdAt: -1 },
      lean: true,

    };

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
    patient.phone = req.body.phone
    patient.branch = req.body.branch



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