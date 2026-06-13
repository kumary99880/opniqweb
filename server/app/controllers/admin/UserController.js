const User = require("../../models/User");

exports.index = async (req, res) => {
  try {
    const query = {};
    const { search, role,blocked } = req.query;

  
    if (search) {
      const regex = new RegExp(search, 'i');
      query.$or = [
        { name: regex },
        { phone: regex },
        { username: regex },
        { email: regex },
      ];
    }

    
    if (role) {
      query.role = role;
    }

     if (blocked === true) {
      query.blocked = blocked;
    }
    else{
        query.blocked = blocked;
    }


   
    const users = await User.paginate(query, {
      page: req.query.page || 1,
      limit: req.query.limit || 10,
      sort: { createdAt: -1 }, 
    });

    res.status(200).json({
      success: true,
      data: users,
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message,
    });
  }
};


exports.show= async(req,res)=>{
  try {
    
    const user = await User.findById(req.params.id)
    if(!user){
      es.status(500).json({
      success: false,
      message:"User not found"
    });
    }

    res.status(200).json({
      success:true,
      data:user
    })
  } catch (error) {
     res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message,
    });
  }
}

exports.getUserByPhone = async (req, res) => {
  try {
    const { phone } = req.params;
    
    // Validate phone number (should be 10 digits)
    if (!phone || !/^\d{10}$/.test(phone)) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid 10-digit phone number'
      });
    }

    // Find user by phone number
    const user = await User.findOne({ phone: phone });
    
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found with this phone number'
      });
    }

    // Find patient record by phone number
    const Patient = require("../../models/Patient");
    const patient = await Patient.findOne({ phone: phone });

    let lastAppointment = null;
    if (patient) {
      // Find the last appointment for this patient
      const Appointment = require("../../models/Appointment");
      lastAppointment = await Appointment.findOne({ 
        patient_id: patient._id 
      })
      .sort({ createdAt: -1 })
      .populate('hospital', 'name')
      .populate('branch', 'name')
      .populate('doctor', 'name')
     
    }

    // Return user data (excluding sensitive information like password and OTP)
    const userData = {
      _id: user._id,
      name: user.name,
      phone: user.phone,
      username: user.username,
      email: user.email,
      role: user.role,
      dateOfBirth: user.dateOfBirth,
      gender: user.gender,
      address: user.address,
      blocked: user.blocked,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt
    };

    // Format last appointment data if exists
    let lastAppointmentData = null;
    if (lastAppointment) {
      lastAppointmentData = {
        _id: lastAppointment._id,
        appointmentDateTime: lastAppointment.appointmentDateTime,
        reason: lastAppointment.reason,
        status: lastAppointment.status,
        notes: lastAppointment.notes,
        hospital: lastAppointment.hospital?.name || 'N/A',
        branch: lastAppointment.branch?.name || 'N/A',
        doctor: lastAppointment.doctor?.name || 'N/A',
        specialty: lastAppointment.doctor?.specialty?.name || 'N/A',
        createdAt: lastAppointment.createdAt
      };
    }

    res.status(200).json({
      success: true,
      data: {
        user: userData,
        lastAppointment: lastAppointmentData
      },
      message: 'User information retrieved successfully'
    });

  } catch (error) {
    console.error('Error fetching user by phone:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
};
