const Doctor = require('../../models/Doctor');
const Hospital = require('../../models/Hospital');
const Branch = require('../../models/Branch');
const User = require('../../models/User');
const { uploadToS3, getS3Url } = require('../../../config/s3upload');

function mapFieldNames(body) {
  return {
    name: body.name,
    email: body.email,
    phone: body.phone,
    specialization: body.specialization,
    qualification: body.qualification,
    experience: body.experience,
    licenseNumber: body.license_number,
    address: body.address,
    city: body.city,
    state: body.state,
    pinCode: body.pinCode,
    dateOfBirth: body.date_of_birth,
    gender: body.gender,
    consultationFee: body.consultation_fee,
    hospital_id: body.hospital_id,
    branch_id: body.branch_id,
    user_id: body.user_id,
    status: body.status,
    facebook: body.facebook,
    instagram: body.instagram,
    youtube: body.youtube,
    linkedin: body.linkedin,
    bio: body.bio,

    // ⭐ IMPORTANT — weeklySlots support
    weeklySlots: body.weeklySlots
      ? typeof body.weeklySlots === "string"
        ? JSON.parse(body.weeklySlots)
        : body.weeklySlots
      : undefined
  };
}



// Helper function to map backend field names to frontend field names
// const mapFieldNamesReverse = (data) => {
//   const reverseFieldMapping = {
//     'consultationFee': 'consultation_fee',
//     'dateOfBirth': 'date_of_birth',
//     'licenseNumber': 'license_number',
//     'availableDays': 'available_days',
//     'availableTimeSlots': 'available_time_slots'
   
//   };

//   const mappedData = {};

//   for (const [key, value] of Object.entries(data)) {
//     const mappedKey = reverseFieldMapping[key] || key;
//     mappedData[mappedKey] = value;
//   }

//   return mappedData;
// };

function mapFieldNamesReverse(doc) {
  return {
    _id: doc._id,
    name: doc.name,
    email: doc.email,
    phone: doc.phone,
    specialization: doc.specialization,
    qualification: doc.qualification,
    experience: doc.experience,
    license_number: doc.licenseNumber,
    address: doc.address,
    city: doc.city,
    state: doc.state,
    pinCode: doc.pinCode,
    date_of_birth: doc.dateOfBirth,
    gender: doc.gender,
    consultation_fee: doc.consultationFee,
    hospital_id: doc.hospital_id,
    branch_id: doc.branch_id,
    user_id: doc.user_id,
    status: doc.status,
    profileImage: doc.profileImage,
    facebook: doc.facebook,
    instagram: doc.instagram,
    youtube: doc.youtube,
    linkedin: doc.linkedin,
    bio: doc.bio,

    // ⭐ Include weeklySlots EXACTLY as stored
    weeklySlots: doc.weeklySlots,
  };
}


// Helper function to validate and categorize time slots
const validateAndCategorizeTimeSlots = (timeSlots) => {
  if (!Array.isArray(timeSlots)) {
    throw new Error('Time slots must be an array');
  }

  const getTimeCategory = (time) => {
    if (!time) return 'morning';
    const hour = parseInt(time.split(':')[0]);
    if (hour >= 5 && hour < 12) return 'morning';
    if (hour >= 12 && hour < 17) return 'afternoon';
    if (hour >= 17 && hour < 21) return 'evening';
    return 'night';
  };

  return timeSlots.map(slot => {
    if (!slot.from || !slot.to) {
      throw new Error('Each time slot must have both from and to times');
    }

    // Validate time format
    const timeRegex = /^([01]?[0-9]|2[0-3]):[0-5][0-9]$/;
    if (!timeRegex.test(slot.from) || !timeRegex.test(slot.to)) {
      throw new Error('Time must be in HH:MM format');
    }

    // Validate that from time is before to time
    const fromMinutes = parseInt(slot.from.split(':')[0]) * 60 + parseInt(slot.from.split(':')[1]);
    const toMinutes = parseInt(slot.to.split(':')[0]) * 60 + parseInt(slot.to.split(':')[1]);

    if (fromMinutes >= toMinutes) {
      throw new Error('From time must be before to time');
    }

    // Auto-categorize if category is not provided or invalid
    const validCategories = ['morning', 'afternoon', 'evening', 'night'];
    const category = validCategories.includes(slot.category)
      ? slot.category
      : getTimeCategory(slot.from);

    return {
      from: slot.from,
      to: slot.to,
      category: category
    };
  });
};

function validateAndProcessWeeklySlots(weeklySlots) {
  const days = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
  const processedSlots = {};

  days.forEach(day => {
    processedSlots[day] = {
      isActive: false,
      slots: []
    };

    if (weeklySlots[day] && weeklySlots[day].isActive) {
      processedSlots[day].isActive = true;

      if (Array.isArray(weeklySlots[day].slots)) {
        weeklySlots[day].slots.forEach(slot => {
          // Validate time format
          const timeRegex = /^([01]?[0-9]|2[0-3]):[0-5][0-9]$/;

          if (!slot.from || !timeRegex.test(slot.from)) {
            throw new Error(`Invalid from time format for ${day}: ${slot.from}`);
          }

          if (!slot.to || !timeRegex.test(slot.to)) {
            throw new Error(`Invalid to time format for ${day}: ${slot.to}`);
          }

          // Validate time range
          const fromTime = new Date(`1970-01-01T${slot.from}:00`);
          const toTime = new Date(`1970-01-01T${slot.to}:00`);

          if (fromTime >= toTime) {
            throw new Error(`From time must be before to time for ${day}: ${slot.from} - ${slot.to}`);
          }

          processedSlots[day].slots.push({
            from: slot.from,
            to: slot.to
          });
        });
      }
    }
  });

  return processedSlots;
}




function mapFieldNames(body = {}) {
  return {
    name: body?.name ?? "",
    email: body?.email ?? "",
    phone: body?.phone ?? "",
    specialization: body?.specialization ?? "",
    qualification: body?.qualification ?? "",
    experience: body?.experience ?? "",
    licenseNumber: body?.license_number ?? "",
    address: body?.address ?? "",
    city: body?.city ?? "",
    state: body?.state ?? "",
    pinCode: body?.pinCode ?? "",
    dateOfBirth: body?.date_of_birth ?? "",
    gender: body?.gender ?? "",
    consultationFee: body?.consultation_fee ?? "",
       weeklySlots: JSON.parse(body.weeklySlots || "{}"),
    branch_id: body?.branch_id ?? "",
    status: body?.status ?? "",
    profileImage: body?.profileImage ?? "",
    from: body?.from ?? "",
    to: body?.to ?? "",
    bio: body?.bio ?? "",
    facebook: body?.facebook ?? "",
    instagram: body?.instagram ?? "",
    youtube: body?.youtube ?? "",
    linkedin: body?.linkedin ?? "",
    password: body?.password ?? ""
  };
}




// Get all doctors for the hospital
exports.index = async (req, res) => {
  try {

    // Get hospital from authenticated user
    const hospital = await Hospital.findOne({ user_id: req.user._id });
    if (!hospital) {
      return res.status(404).json({ success: false, message: 'Hospital not found' });
    }




    const options = {
      page: parseInt(req.query.page, 10) || 1,
      limit: parseInt(req.query.limit, 10) || 10,
      sort: { createdAt: -1 },
      lean: true,
      populate: [
        { path: 'branch', select: 'name address city' }
      ]
    };


    const query = { hospital_id: hospital._id };


    if (req.query.branch) {
      query.branch_id = req.query.branch;
    }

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



    const results = await Doctor.paginate(query, options);

    for(const doctor of results.docs)
      doctor.profileImage = getS3Url(doctor.profileImage)

    res.status(200).json({
      success: true,
      data: results
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};

// Get single doctor
exports.show = async (req, res) => {
  try {

    const hospital = await Hospital.findOne({ user_id: req.user._id });
    if (!hospital) {
      return res.status(404).json({ success: false, message: 'Hospital not found' });
    }

    const doctor = await Doctor.findOne({
      _id: req.params.id,
      hospital_id: hospital._id
    })
      .populate('branch_id', 'name address city state pinCode')
      .populate('hospital_id', 'name email phone')
      .populate('user_id', 'name username email phone');

    if (!doctor) {
      return res.status(404).json({ success: false, message: 'Doctor not found' });
    }

    if(doctor.profileImage){
      doctor.profileImage = await getS3Url(doctor.profileImage)
    }


    const doctorData = doctor.toObject();
    const mappedDoctor = mapFieldNamesReverse(doctorData);

    res.status(200).json({ success: true, data: mappedDoctor });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};


// Update doctor
// exports.update = async (req, res) => {
//   try {
//     // Get hospital from authenticated user
//     const hospital = await Hospital.findOne({ user_id: req.user._id });
//     if (!hospital) {
//       return res.status(404).json({ success: false, message: 'Hospital not found' });
//     }

//     const doctor = await Doctor.findOne({
//       _id: req.params.id,
//       hospital_id: hospital._id
//     });

//     if (!doctor) {
//       return res.status(404).json({ success: false, message: 'Doctor not found' });
//     }

//     if (req.file) {
//       const imageUrl = await uploadToS3(req, req.file, "doctor");
//       req.body.profileImage = imageUrl;
//     }

//     // Map frontend field names to backend field names
//     const mappedData = mapFieldNames(req.body);

//     // If branch_id is being updated, verify it belongs to the hospital
//     if (mappedData.branch_id && mappedData.branch_id !== doctor.branch_id.toString()) {
//       const branch = await Branch.findOne({
//         _id: mappedData.branch_id,
//         hospital_id: hospital._id
//       });
//       if (!branch) {
//         return res.status(404).json({ success: false, message: 'Branch not found or does not belong to your hospital' });
//       }
//     }

//     // Check if email is being changed and if it already exists
//     if (mappedData.email && mappedData.email !== doctor.email) {
//       const existingDoctor = await Doctor.findOne({
//         email: mappedData.email,
//         _id: { $ne: doctor._id }
//       });
//       if (existingDoctor) {
//         return res.status(400).json({ success: false, message: 'Doctor with this email already exists' });
//       }
//     }

//     // Check if license number is being changed and if it already exists
//     if (mappedData.licenseNumber && mappedData.licenseNumber !== doctor.licenseNumber) {
//       const existingLicense = await Doctor.findOne({
//         licenseNumber: mappedData.licenseNumber,
//         _id: { $ne: doctor._id }
//       });
//       if (existingLicense) {
//         return res.status(400).json({ success: false, message: 'Doctor with this license number already exists' });
//       }
//     }

//     // Validate and process time slots if provided
//     let updateData = { ...mappedData, updatedAt: Date.now() };
//     if (mappedData.availableTimeSlots) {
//       try {
//         updateData.availableTimeSlots = validateAndCategorizeTimeSlots(mappedData.availableTimeSlots);
//       } catch (error) {
//         return res.status(400).json({ success: false, message: error.message });
//       }
//     }

//     // Update doctor
//     const updatedDoctor = await Doctor.findByIdAndUpdate(
//       req.params.id,
//       updateData,
//       { new: true, runValidators: true }
//     )
//       .populate('branch', 'name address city')
//       .populate('hospital', 'name');

//     // Map field names for frontend response
//     const doctorData = updatedDoctor.toObject();
//     const mappedDoctor = mapFieldNamesReverse(doctorData);

//     res.status(200).json({
//       success: true,
//       data: mappedDoctor,
//       message: 'Doctor updated successfully'
//     });
//   } catch (error) {
//     if (error.name === 'ValidationError') {
//       const messages = Object.values(error.errors).map(val => val.message);
//       return res.status(400).json({ success: false, message: messages });
//     }

//     res.status(500).json({ success: false, message: 'Server error', error: error.message });
//   }
// };



exports.update = async (req, res) => {
  try {
    const hospital = await Hospital.findOne({ user_id: req.user._id });
    if (!hospital) {
      return res.status(404).json({ success: false, message: 'Hospital not found' });
    }

    const doctor = await Doctor.findOne({
      _id: req.params.id,
      hospital_id: hospital._id
    });

    if (!doctor) {
      return res.status(404).json({ success: false, message: 'Doctor not found' });
    }

    // Upload image
    if (req.file) {
      const imageUrl = await uploadToS3(req, req.file, "doctor");
      req.body.profileImage = imageUrl;
    }

    // Map frontend → backend fields
    const mappedData = mapFieldNames(req.body);

    // Verify branch
    if (mappedData.branch_id && mappedData.branch_id !== doctor.branch_id.toString()) {
      const branch = await Branch.findOne({
        _id: mappedData.branch_id,
        hospital_id: hospital._id
      });
      if (!branch) {
        return res.status(400).json({ success: false, message: "Branch does not belong to your hospital" });
      }
    }

    // Check duplicate email
    if (mappedData.email && mappedData.email !== doctor.email) {
      const exists = await Doctor.findOne({
        email: mappedData.email,
        _id: { $ne: doctor._id }
      });
      if (exists) {
        return res.status(400).json({ success: false, message: "Email already exists" });
      }
    }

    // Check duplicate license
    if (mappedData.licenseNumber && mappedData.licenseNumber !== doctor.licenseNumber) {
      const exists = await Doctor.findOne({
        licenseNumber: mappedData.licenseNumber,
        _id: { $ne: doctor._id }
      });
      if (exists) {
        return res.status(400).json({ success: false, message: "License number already exists" });
      }
    }

    let updateData = { ...mappedData, updatedAt: Date.now() };

    // ⭐ SAVE weeklySlots if provided
    if (mappedData.weeklySlots) {
      updateData.weeklySlots = mappedData.weeklySlots;
    }

    // Update doctor
    const updatedDoctor = await Doctor.findByIdAndUpdate(
      req.params.id,
      updateData,
      { new: true, runValidators: true }
    )
      .populate('branch_id', 'name address city')
      .populate('hospital_id', 'name')
      .populate('user_id', 'name');

    const mappedDoctor = mapFieldNamesReverse(updatedDoctor.toObject());

    res.status(200).json({
      success: true,
      data: mappedDoctor,
      message: "Doctor updated successfully"
    });
  } catch (error) {
    console.log(error);
    return res.status(500).json({ success: false, message: error.message });
  }
};




// Delete doctor

exports.store = async (req, res) => {
  let savedUser; // Declare savedUser outside try block

  try {
    const hospital = await Hospital.findOne({ user_id: req.user._id });
    if (!hospital) {
      return res.status(404).json({ success: false, message: 'Hospital not found' });
    }

    const branch = await Branch.findOne({
      _id: req.body.branch_id,
      hospital_id: hospital._id
    });
    if (!branch) {
      return res.status(404).json({ success: false, message: 'Branch not found or does not belong to your hospital' });
    }

    // Map frontend field names to backend field names
    const mappedData = mapFieldNames(req.body);

    // Check if email already exists in Doctor collection
    const existingDoctor = await Doctor.findOne({ email: mappedData.email });
    if (existingDoctor) {
      return res.status(400).json({ success: false, message: 'Doctor with this email already exists' });
    }

    // Check if email already exists in User collection
    const existingUser = await User.findOne({ email: mappedData.email });
    if (existingUser) {
      return res.status(400).json({ success: false, message: 'User with this email already exists' });
    }

    // Check if license number already exists
    const existingLicense = await Doctor.findOne({ licenseNumber: mappedData.licenseNumber });
    if (existingLicense) {
      return res.status(400).json({ success: false, message: 'Doctor with this license number already exists' });
    }

    // Validate and process weekly slots
    let processedWeeklySlots = {
      monday: { isActive: false, slots: [] },
      tuesday: { isActive: false, slots: [] },
      wednesday: { isActive: false, slots: [] },
      thursday: { isActive: false, slots: [] },
      friday: { isActive: false, slots: [] },
      saturday: { isActive: false, slots: [] },
      sunday: { isActive: false, slots: [] }
    };

    if (mappedData.weeklySlots && typeof mappedData.weeklySlots === 'object') {
      try {
        processedWeeklySlots = validateAndProcessWeeklySlots(mappedData.weeklySlots);
      } catch (error) {
        return res.status(400).json({ success: false, message: error.message });
      }
    }

    // Generate username from name without spaces + random number
    const generateUsername = (name) => {
      const baseUsername = name.replace(/\s+/g, '').toLowerCase();
      const randomNum = Math.floor(1000 + Math.random() * 9000); // 4-digit random number
      return `${baseUsername}${randomNum}`;
    };

    let username = generateUsername(mappedData.name);

    // Check if username already exists
    const existingUsername = await User.findOne({ username });
    if (existingUsername) {
      // If username exists, generate a new one with different random number
      username = generateUsername(mappedData.name);
    }

    // Create user
    const newUser = new User({
      name: mappedData.name,
      username: username,
      email: mappedData.email,
      phone: mappedData.phone,
      role: "Doctor",
      password: mappedData.password || "doctor@123",
      blocked: false
    });

    savedUser = await newUser.save(); // Assign to the outer variable

    // Create doctor
    const newDoctor = new Doctor({
      name: mappedData.name,
      email: mappedData.email,
      phone: mappedData.phone,
      specialization: mappedData.specialization,
      qualification: mappedData.qualification,
      experience: mappedData.experience,
      licenseNumber: mappedData.licenseNumber,
      address: mappedData.address,
      city: mappedData.city,
      state: mappedData.state,
      pinCode: mappedData.pinCode,
      dateOfBirth: mappedData.dateOfBirth,
      gender: mappedData.gender,
      consultationFee: mappedData.consultationFee,
      weeklySlots: processedWeeklySlots,
      hospital_id: hospital._id,
      branch_id: mappedData.branch_id,
      user_id: savedUser._id,
      status: mappedData.status || 'active',
      profileImage: mappedData.profileImage,
      bio: mappedData.bio,
      from: mappedData.from,
      to: mappedData.to,
      facebook: mappedData.facebook,
      instagram: mappedData.instagram,
      youtube: mappedData.youtube,
      linkedin: mappedData.linkedin
    });

    const savedDoctor = await newDoctor.save();

    // Populate the response
    const populatedDoctor = await Doctor.findById(savedDoctor._id)
      .populate('branch', 'name address city')
      .populate('hospital', 'name')
      .populate('user', 'name username email phone');

    res.status(201).json({
      success: true,
      data: populatedDoctor,
      message: 'Doctor created successfully',
      credentials: {
        username: username,
        password: mappedData.password || "doctor@123"
      }
    });
  } catch (error) {
    console.error('Doctor Store Error:', error);

    // If there's an error, delete the created user to maintain data consistency
    if (savedUser) {
      await User.findByIdAndDelete(savedUser._id);
    }

    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map(val => val.message);
      return res.status(400).json({ success: false, message: messages.join(', ') });
    }

    if (error.code === 11000) {
      return res.status(400).json({
        success: false,
        message: 'Duplicate field value entered. Please check email or license number.'
      });
    }

    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
};

exports.destroy = async (req, res) => {
  try {
    // Get hospital from authenticated user
    const hospital = await Hospital.findOne({ user_id: req.user._id });
    if (!hospital) {
      return res.status(404).json({ success: false, message: 'Hospital not found' });
    }

    const doctor = await Doctor.findOne({
      _id: req.params.id,
      hospital_id: hospital._id
    });

    if (!doctor) {
      return res.status(404).json({ success: false, message: 'Doctor not found' });
    }

    // Delete the doctor
    await Doctor.findByIdAndDelete(req.params.id);

    res.status(200).json({ success: true, message: 'Doctor deleted successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};

// Update doctor status
exports.updateStatus = async (req, res) => {
  try {
    const { status } = req.body;

    if (!status || !['active', 'inactive', 'suspended'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid status value' });
    }

    // Get hospital from authenticated user
    const hospital = await Hospital.findOne({ user_id: req.user._id });
    if (!hospital) {
      return res.status(404).json({ success: false, message: 'Hospital not found' });
    }

    const doctor = await Doctor.findOne({
      _id: req.params.id,
      hospital_id: hospital._id
    });

    if (!doctor) {
      return res.status(404).json({ success: false, message: 'Doctor not found' });
    }

    doctor.status = status;
    doctor.updatedAt = Date.now();
    await doctor.save();

    res.status(200).json({
      success: true,
      data: doctor,
      message: 'Doctor status updated successfully'
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};

// Get doctors by branch
exports.getByBranch = async (req, res) => {
  try {
    // Get hospital from authenticated user
    const hospital = await Hospital.findOne({ user_id: req.user._id });
    if (!hospital) {
      return res.status(404).json({ success: false, message: 'Hospital not found' });
    }

    // Verify branch belongs to the hospital
    const branch = await Branch.findOne({
      _id: req.params.branchId,
      hospital_id: hospital._id
    });
    if (!branch) {
      return res.status(404).json({ success: false, message: 'Branch not found or does not belong to your hospital' });
    }

    const doctors = await Doctor.find({
      branch_id: req.params.branchId,
      hospital_id: hospital._id
    })
      .sort({ createdAt: -1 });

    res.status(200).json({ success: true, data: doctors });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};



