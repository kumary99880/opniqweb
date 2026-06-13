const Branch = require('../../models/Branch');
const Doctor = require('../../models/Doctor');
const Hospital = require('../../models/Hospital');
const Patient = require('../../models/Patient');
const User = require('../../models/User');
const mongoose = require('mongoose')

// Get all branches with pagination and filters

exports.index = async (req, res) => {
  try {
    const { page = 1, limit = 10, hospital, hospitalName, status, search } = req.query;

    const query = {};
    let hospitalObjectId = null;


    if (hospital && mongoose.Types.ObjectId.isValid(hospital)) {
      hospitalObjectId = hospital;
    }


    else if (hospitalName && typeof hospitalName === "string") {
      const hospitalDoc = await Hospital.findOne({ name: hospitalName }).select("_id");
      if (hospitalDoc) {
        hospitalObjectId = hospitalDoc._id;
      } else {

        return res.status(200).json({
          success: true,
          data: { docs: [], totalDocs: 0, page: parseInt(page), limit: parseInt(limit) },
        });
      }
    }


    if (hospitalObjectId) {
      query.hospital_id = hospitalObjectId;
    }


    if (status) {
      query.status = status;
    }

    if (hospital) {
      query.hospital_id = hospital
    }


    if (search) {
      const regex = new RegExp(search, "i");
      query.$or = [{ name: regex }, { address: regex }];
    }


    const options = {
      page: parseInt(page, 10),
      limit: parseInt(limit, 10),
      sort: { createdAt: -1 },
      populate: [
        { path: "hospital_id", select: "name" },
        { path: "user_id", select: "username name role" },
      ],
    };


    // const branches = await Branch.paginate(query, options);

    const branches = await Branch.paginate(
      { status: 'active', ...query },
      options
    );

    return res.status(200).json({
      success: true,
      data: branches,
    });

  } catch (error) {
    console.error("Error fetching branches:", error);
    return res.status(500).json({
      success: false,
      message: "Error fetching branches",
      error: error.message,
    });
  }
};


exports.doctorShowByBranchId = async (req, res) => {
  try {
    const doctors = await Doctor.find({ branch_id: req.params.branch_id }).select('_id name')

    res.status(200).json({
      success: true,
      data: doctors
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    })
  }
}

exports.patientShowByBranchId = async (req, res) => {
  try {

    const { page = 1, limit = 10 } = req.query;

    const options = {
      page: parseInt(page),
      limit: parseInt(limit),
      sort: { createdAt: -1 },
    };

    const patients = await Patient.paginate({ branch: req.params.id }, options);



    res.status(200).json({
      success: true,
      data: patients
    })

  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    })
  }
}


// Get a single branch by ID

exports.show = async (req, res) => {
  try {
    const branch = await Branch.findById(req.params.id)
      .populate([
        { path: 'hospital_id', select: 'name' },
        { path: 'specialty_id', select: 'name' },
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

// Create a new branch
exports.store = async (req, res) => {
  try {
    const { name, address, city, state, pinCode, contact, hospital_id, latitude, longitude, homeService, serviceRadius, specialty_id } = req.body;

    // Validate required fields
    if (!name || !address || !city || !state || !pinCode || !contact || !hospital_id || !specialty_id) {
      return res.status(400).json({
        success: false,
        message: 'All fields are required'
      });
    }

    // Validate latitude and longitude if provided
    if (latitude !== undefined && (isNaN(latitude) || latitude < -90 || latitude > 90)) {
      return res.status(400).json({
        success: false,
        message: 'Latitude must be a valid number between -90 and 90'
      });
    }

    if (longitude !== undefined && (isNaN(longitude) || longitude < -180 || longitude > 180)) {
      return res.status(400).json({
        success: false,
        message: 'Longitude must be a valid number between -180 and 180'
      });
    }

    // Validate home service fields
    if (homeService === true) {
      if (!serviceRadius || isNaN(serviceRadius) || serviceRadius < 1 || serviceRadius > 100) {
        return res.status(400).json({
          success: false,
          message: 'Service radius is required and must be between 1 and 100 km when home service is enabled'
        });
      }
    }

    // Validate PIN code format (6 digits)
    if (!/^\d{6}$/.test(pinCode)) {
      return res.status(400).json({
        success: false,
        message: 'PIN code must be exactly 6 digits'
      });
    }

    // Validate Indian mobile number format (10 digits starting with 6, 7, 8, or 9)
    const cleanContact = contact.replace(/\D/g, '');
    if (!/^[6-9]\d{9}$/.test(cleanContact)) {
      return res.status(400).json({
        success: false,
        message: 'Contact must be a valid 10-digit Indian mobile number starting with 6, 7, 8, or 9'
      });
    }

    // Verify hospital exists
    const hospital = await Hospital.findById(hospital_id);
    if (!hospital) {
      return res.status(400).json({
        success: false,
        message: 'Hospital not found'
      });
    }

    // Create a user for the branch
    const user = new User();
    // Create a username based on branch name and city
    user.username = `${name.replace(/\s+/g, '').toLowerCase()}_${city.replace(/\s+/g, '').toLowerCase()}`;
    // Set default password
    user.password = "opiniq@123";
    // Set role to branch
    user.role = 'Branch Admin';
    user.name = name;

    let savedUser;
    try {
      savedUser = await user.save();
    } catch (userError) {
      // If username already exists, try with a timestamp
      if (userError.code === 11000) {
        user.username = `${name.replace(/\s+/g, '').toLowerCase()}_${city.replace(/\s+/g, '').toLowerCase()}_${Date.now()}`;
        savedUser = await user.save();
      } else {
        throw userError;
      }
    }

    // Create new branch
    const branch = new Branch({
      name,
      address,
      city,
      state,
      pinCode,
      specialty_id,
      contact: cleanContact,
      hospital_id,
      user_id: savedUser._id,
      ...(latitude !== undefined && { latitude: parseFloat(latitude) }),
      ...(longitude !== undefined && { longitude: parseFloat(longitude) }),
      ...(homeService !== undefined && { homeService: Boolean(homeService) }),
      ...(homeService === true && serviceRadius && { serviceRadius: parseFloat(serviceRadius) })
    });

    await branch.save();

    // Populate hospital and user data for response
    await branch.populate([
      { path: 'hospital_id', select: 'name' },
      { path: 'user_id', select: 'username name role' }
    ]);

    return res.status(201).json({
      success: true,
      message: 'Branch and user created successfully',
      data: branch
    });
  } catch (error) {
    console.error('Error creating branch:', error);
    return res.status(500).json({
      success: false,
      message: 'Error creating branch',
      error: error.message
    });
  }
};

// Update an existing branch
exports.update = async (req, res) => {
  try {
    const { name, address, city, state, pinCode, contact, latitude, longitude, homeService, serviceRadius } = req.body;

    // Validate PIN code format if provided
    if (pinCode && !/^\d{6}$/.test(pinCode)) {
      return res.status(400).json({
        success: false,
        message: 'PIN code must be exactly 6 digits'
      });
    }

    // Validate Indian mobile number format if provided
    if (contact) {
      const cleanContact = contact.replace(/\D/g, '');
      if (!/^[6-9]\d{9}$/.test(cleanContact)) {
        return res.status(400).json({
          success: false,
          message: 'Contact must be a valid 10-digit Indian mobile number starting with 6, 7, 8, or 9'
        });
      }
    }

    // Validate latitude and longitude if provided
    if (latitude !== undefined && (isNaN(latitude) || latitude < -90 || latitude > 90)) {
      return res.status(400).json({
        success: false,
        message: 'Latitude must be a valid number between -90 and 90'
      });
    }

    if (longitude !== undefined && (isNaN(longitude) || longitude < -180 || longitude > 180)) {
      return res.status(400).json({
        success: false,
        message: 'Longitude must be a valid number between -180 and 180'
      });
    }

    // Validate home service fields
    if (homeService === true) {
      if (!serviceRadius || isNaN(serviceRadius) || serviceRadius < 1 || serviceRadius > 100) {
        return res.status(400).json({
          success: false,
          message: 'Service radius is required and must be between 1 and 100 km when home service is enabled'
        });
      }
    }

    // Find branch
    const branch = await Branch.findById(req.params.id);

    if (!branch) {
      return res.status(404).json({
        success: false,
        message: 'Branch not found'
      });
    }

    // Update fields
    if (name) branch.name = name;
    if (address) branch.address = address;
    if (city) branch.city = city;
    if (state) branch.state = state;
    if (pinCode) branch.pinCode = pinCode;
    if (contact) branch.contact = contact.replace(/\D/g, '');
    if (latitude !== undefined) branch.latitude = parseFloat(latitude);
    if (longitude !== undefined) branch.longitude = parseFloat(longitude);
    if (homeService !== undefined) {
      branch.homeService = Boolean(homeService);
      // If home service is disabled, clear the service radius
      if (!homeService) {
        branch.serviceRadius = undefined;
      }
    }
    if (homeService === true && serviceRadius !== undefined) {
      branch.serviceRadius = parseFloat(serviceRadius);
    }

    branch.updatedAt = Date.now();

    await branch.save();
    await branch.populate([
      { path: 'hospital_id', select: 'name' },
      { path: 'user_id', select: 'username name role' }
    ]);

    return res.json({
      success: true,
      message: 'Branch updated successfully',
      data: branch
    });
  } catch (error) {
    console.error('Error updating branch:', error);
    return res.status(500).json({
      success: false,
      message: 'Error updating branch',
      error: error.message
    });
  }
};

// Delete a branch
exports.destroy = async (req, res) => {
  try {
    const branch = await Branch.findById(req.params.id);

    if (!branch) {
      return res.status(404).json({
        success: false,
        message: 'Branch not found'
      });
    }

    await Branch.findByIdAndDelete(req.params.id);

    return res.json({
      success: true,
      message: 'Branch deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting branch:', error);
    return res.status(500).json({
      success: false,
      message: 'Error deleting branch',
      error: error.message
    });
  }
};


exports.status = async (req, res) => {
  try {

    const { status } = req.body;



    const data = await Branch.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true }
    );

    if (!data) {
      return res.status(404).json({
        success: false,
        message: "Branch not found"
      });
    }

    res.status(200).json({
      success: true,
      message: "Status updated successfully",
      data
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};
