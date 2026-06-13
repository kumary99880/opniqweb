const Doctor = require("../../models/Doctor")



exports.show = async (req, res) => {
  try {
    const { id } = req.params; 
   

    const query = {};

    
    if (id) 
      query.branch_id = id;

  
    if (req.body.specializationName) 
      query.specialization = req.body.specializationName;

    const doctors = await Doctor.find(query)
      .populate('hospital_id', 'name')
      .populate('branch_id', 'name address');

    if (!doctors.length) {
      return res.status(404).json({
        success: false,
        message: 'No doctors found',
      });
    }

    res.status(200).json({
      success: true,
      total: doctors.length,
      data: doctors,
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};












