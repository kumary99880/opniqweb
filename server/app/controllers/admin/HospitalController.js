const Hospital = require('../../models/Hospital');
const User = require('../../models/User');
const { sendHospitalWelcomeEmail } = require('../../../config/emailService');
const Branch = require('../../models/Branch');
const Appointment = require('../../models/Appointment');
const mongoose = require('mongoose');
const Specialty = require('../../models/Specialty');

// Get all hospitals with pagination
exports.index = async (req, res) => {
  try {
    // Pagination options
    const options = {
      page: parseInt(req.query.page, 10) || 1,
      limit: parseInt(req.query.limit, 10) || 10,
      sort: { createdAt: -1 },
      populate: ['specialty_id', 'user_id'],
      lean: true
    };

    // Filter options
    const query = {};

    // Add status filter if provided
    if (req.query.status && ['active', 'inactive'].includes(req.query.status)) {
      query.status = req.query.status;
    }

    // Add search by name, city, or email if provided
    if (req.query.search) {
      query.$or = [
        { name: { $regex: req.query.search, $options: 'i' } },
        { city: { $regex: req.query.search, $options: 'i' } },
        { email: { $regex: req.query.search, $options: 'i' } }
      ];
    }

    // Add specialty filter if provided
    if (req.query.specialty) {
      const spec = await Specialty.findOne({
        name: { $regex: req.query.specialty, $options: 'i' }
      });

      if (spec) {
        query.specialty_id = { $in: [spec._id] };
      } else {
        return res.status(200).json({
          success: true,
          data: { docs: [], totalDocs: 0 },
          message: "No hospitals found for this specialty"
        });
      }
    }

    const result = await Hospital.paginate(query, options);

    res.status(200).json({
      success: true,
      data: result
    })
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};

// Get single hospital
exports.show = async (req, res) => {
  try {
    const hospital = await Hospital.findById(req.params.id).populate('user').lean();
    if (!hospital) {
      return res.status(404).json({ success: false, message: 'Hospital not found' });
    }

    res.status(200).json({ success: true, data: hospital });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};

// Create new hospital
// exports.store = async (req, res) => {
//   try {
//     const newHospital = new Hospital();
//     newHospital.name = req.body.name;
//     newHospital.email = req.body.email;
//     newHospital.website = req.body.website;
//     newHospital.specialty_id = req.body.specialty_id;
//     newHospital.description = req.body.description;
//     newHospital.phone = req.body.phone;


//     const user = new User()
//     // create a username
//     user.username = req.body.name.replace(/\s+/g, '').toLowerCase();
//     // create a password
//     const defaultPassword = "opiniq@123";
//     user.password = defaultPassword;
//     // set role to client
//     user.role = 'Hospital Admin';

//     user.name = req.body.name;

//     const savedUser = await user.save();

//     newHospital.user_id = savedUser._id;

//     const savedHospital = await newHospital.save();

//     // Send welcome email with login credentials
//     try {
//       const emailData = {
//         name: req.body.name,
//         email: req.body.email,
//         username: user.username,
//         password: defaultPassword
//       };

//       const emailResult = await sendHospitalWelcomeEmail(emailData);

//       if (emailResult.success) {
//         console.log('Welcome email sent successfully to:', req.body.email);
//       } else {
//         console.error('Failed to send welcome email:', emailResult.error);
//       }
//     } catch (emailError) {
//       console.error('Error sending welcome email:', emailError.message);
//       // Don't fail the hospital creation if email fails
//     }

//     res.status(201).json({ 
//       success: true, 
//       data: savedHospital, 
//       message: 'Hospital created successfully and welcome email sent' 
//     });
//   } catch (error) {
//     if (error.name === 'ValidationError') {
//       const messages = Object.values(error.errors).map(val => val.message);
//       return res.status(400).json({ success: false, message: messages });
//     }

//     res.status(500).json({ success: false, message: 'Server error', error: error.message });
//   }
// };


exports.store = async (req, res) => {
  try {
    const newHospital = new Hospital();
    newHospital.name = req.body.name;
    newHospital.email = req.body.email;
    newHospital.website = req.body.website;
    newHospital.description = req.body.description;
    newHospital.phone = req.body.phone;

    // ✅ specialty_id fix — supports string or array
    let specialtyIds = req.body.specialty_id;

    if (typeof specialtyIds === "string") {
      try {
        specialtyIds = JSON.parse(specialtyIds);
      } catch (e) {
        return res.status(400).json({
          success: false,
          message: "Invalid specialty_id format"
        });
      }
    }

    if (!Array.isArray(specialtyIds)) {
      return res.status(400).json({
        success: false,
        message: "specialty_id must be an array"
      });
    }

    // remove duplicates + validate objectIds
    specialtyIds = specialtyIds
      .filter((id, index, self) => self.indexOf(id) === index)
      .filter(id => mongoose.Types.ObjectId.isValid(id));

    newHospital.specialty_id = specialtyIds;

    // ===============================
    //      USER CREATE SECTION
    // ===============================

    const user = new User();

    // username generated from hospital name
    let baseUsername = req.body.name.replace(/\s+/g, "").toLowerCase();
    let finalUsername = baseUsername;

    // check if username already exists
    const existingUser = await User.findOne({ username: finalUsername });

    if (existingUser) {
      finalUsername = baseUsername + Math.floor(Math.random() * 1000);
    }

    user.username = finalUsername;

    // default password
    const defaultPassword = "opiniq@123";
    user.password = defaultPassword;
    user.role = "Hospital Admin";
    user.name = req.body.name;

    const savedUser = await user.save();

    newHospital.user_id = savedUser._id;

    const savedHospital = await newHospital.save();

    // Send welcome email
    try {
      const emailData = {
        name: req.body.name,
        email: req.body.email,
        username: finalUsername,
        password: defaultPassword
      };

      const emailResult = await sendHospitalWelcomeEmail(emailData);

      if (emailResult.success) {
        console.log("Welcome email sent successfully to:", req.body.email);
      } else {
        console.error("Failed to send welcome email:", emailResult.error);
      }
    } catch (emailError) {
      console.error("Error sending welcome email:", emailError.message);
    }

    res.status(201).json({
      success: true,
      data: savedHospital,
      message: "Hospital created successfully and welcome email sent"
    });

  } catch (error) {
    if (error.name === "ValidationError") {
      const messages = Object.values(error.errors).map(val => val.message);
      return res.status(400).json({ success: false, message: messages });
    }

    res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message
    });
  }
};


// Update hospital
exports.update = async (req, res) => {
  try {
    const hospital = await Hospital.findById(req.params.id);

    if (!hospital) {
      return res.status(404).json({ success: false, message: 'Hospital not found' });
    }

    // Update fields
    const updatedHospital = await Hospital.findByIdAndUpdate(
      req.params.id,
      { ...req.body, updatedAt: Date.now() },
      { new: true, runValidators: true }
    );

    res.status(200).json({ success: true, data: updatedHospital, message: 'Hospital updated successfully' });
  } catch (error) {
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map(val => val.message);
      return res.status(400).json({ success: false, message: messages });
    }

    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};

// Delete hospital
exports.destroy = async (req, res) => {
  try {
    const hospital = await Hospital.findById(req.params.id);

    // If not found
    if (!hospital) {
      return res.status(404).json({
        success: false,
        message: "Hospital not found"
      });
    }

    // Delete hospital
    await Hospital.findByIdAndDelete(req.params.id);

    res.status(200).json({
      success: true,
      message: "Hospital deleted successfully"
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message
    });
  }
};


// Update hospital status
exports.updateStatus = async (req, res) => {
  try {
    const { status } = req.body;

    console.log("nsakldascvzc", status)

    if (!status || !['active', 'inactive'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid status value' });
    }

    const hospital = await Hospital.findById(req.params.id);

    if (!hospital) {
      return res.status(404).json({ success: false, message: 'Hospital not found' });
    }

    hospital.status = status;
    hospital.updatedAt = Date.now();
    await hospital.save();

    res.status(200).json({ success: true, data: hospital, message: 'Hospital status updated successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};

exports.branchShowByHospitalId = async (req, res) => {
  try {

    const { page = 1, limit = 10 } = req.query;

    const options = {
      page: parseInt(page),
      limit: parseInt(limit),
      sort: { createdAt: -1 },
    };

    const branches = await Branch.paginate({ hospital_id: req.params.id }, options);



    res.status(200).json({
      success: true,
      data: branches
    })

  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    })
  }
}


exports.appointmentShowByHospitalId = async (req, res) => {
  try {

    const { page = 1, limit = 10 } = req.query;

    const options = {
      page: parseInt(page),
      limit: parseInt(limit),
      sort: { createdAt: -1 },
      populate: [
        {
          path: 'patient',
          select: 'name phone age gender location'
        },
        {
          path: 'hospital',
          select: 'name'
        },
        {
          path: 'branch',
          select: 'name'
        },
        {
          path: 'doctor',

        },
        {
          path: 'user_id',
          select: 'name phone'
        }
      ],
    };

    const appoitments = await Appointment.paginate({ hospital: req.params.id }, options);



    res.status(200).json({
      success: true,
      data: appoitments
    })

  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    })
  }
}


exports.resetPassword = async (req, res) => {
  try {
    const { username, newPassword } = req.body;

    if (!username || !newPassword) {
      return res.status(400).json({
        success: false,
        message: "username and newPassword are required"
      });
    }

    const user = await User.findOne({ username });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found"
      });
    }


    user.password = newPassword;

    user.isPasswordChanged = true;
    await user.save();

    res.status(200).json({
      success: true,
      message: "Password reset successful"
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};