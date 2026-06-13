const Doctor = require("../../models/Doctor");

exports.index=async (req, res) => {
    try {
        const doctors = await Doctor.paginate({},{
            page: req.query.page || 1,
            limit: req.query.limit || 10,
            populate: ['hospital', 'branch'],
            sort: { createdAt: -1 },
            lean: true
        })
       
        return res.json({
            success: true,
            data: doctors
        });
    } catch (error) {
        return res.json({
            success: false,
            message: error.message
        });
    }
};


exports.show = async (req, res) => {
    try {
        const doctorId = req.params.id;
        const doctor = await Doctor.findById(doctorId)
            .populate('hospital')
            .populate('branch')
            .lean();

        if (!doctor) {
            return res.status(404).json({
                success: false,
                message: 'Doctor not found'
            });
        }

        return res.json({
            success: true,
            data: doctor
        });
    } catch (error) {
        return res.json({
            success: false,
            message: error.message
        });
    }
}



exports.getAvailableSlotsByDay = async (req, res) => {
  try {
    const { day } = req.query; 

    if (!day) {
      return res.status(400).json({
        success: false,
        message: 'Day is required (e.g., ?day=Monday)'
      });
    }

    
    const doctors = await Doctor.find({
      availableDays: day
    })
      .select('name availableDays availableTimeSlots branch_id hospital_id')
      .populate('branch_id', 'name city state')
      .populate('hospital_id', 'name')
      .lean();

    if (!doctors || doctors.length === 0) {
      return res.status(404).json({
        success: false,
        message: `No doctors available on ${day}`
      });
    }

    // Prepare response
    const result = doctors.map(doc => ({
      _id: doc._id,
      name: doc.name,
      hospital: doc.hospital_id?.name || 'N/A',
      branch: doc.branch_id?.name || 'N/A',
      availableDay: day,
      availableTimeSlots: Array.isArray(doc.availableTimeSlots)
        ? doc.availableTimeSlots
        : []
    }));

    res.status(200).json({
      success: true,
      day,
      totalDoctors: result.length,
      data: result
    });

  } catch (error) {
    console.error('Error fetching available slots:', error);
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};