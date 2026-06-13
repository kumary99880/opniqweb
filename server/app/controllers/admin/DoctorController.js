const { getS3Url } = require("../../../config/s3upload");
const Appointment = require("../../models/Appointment");
const Branch = require("../../models/Branch");
const Doctor = require("../../models/Doctor");
const Hospital = require("../../models/Hospital");
const moment = require("moment-timezone");

exports.index = async (req, res) => {
  try {
    const {
      branch,
      branch_id,
      status,
      search,
      specialization,
      page = 1,
      limit = 10
    } = req.query;

    const query = {};

    // ✅ 1️⃣ Handle branch filter (by ID or name)
    const branchValue = branch_id || branch;
    if (branchValue) {
      const isObjectId = /^[0-9a-fA-F]{24}$/.test(branchValue);
      if (isObjectId) {
        query.branch_id = branchValue;
      } else {
        const branchDoc = await Branch.findOne({
          name: { $regex: branchValue, $options: 'i' }
        }).select('_id');

        // If branch not found → return empty result early
        if (!branchDoc) {
          return res.status(200).json({
            success: true,
            totalDocs: 0,
            totalPages: 0,
            currentPage: 1,
            limit: parseInt(limit, 10),
            data: [],
          });
        }
        query.branch_id = branchDoc._id;
      }
    }



    // ✅ 3️⃣ Search (name, email, specialization)
    if (search?.trim()) {
      const s = search.trim();
      query.$or = [
        { name: { $regex: s, $options: 'i' } },
        { email: { $regex: s, $options: 'i' } },
        { specialization: { $regex: s, $options: 'i' } }
      ];
    }

    // ✅ 4️⃣ Specialization filter
    if (specialization?.trim()) {
      query.specialization = { $regex: specialization.trim(), $options: 'i' };
    }

    if (status) {
      query.status = status
    }

    // ✅ 5️⃣ Pagination & populate options
    const options = {
      page: parseInt(page, 10),
      limit: parseInt(limit, 10),
      sort: { createdAt: -1 },
      lean: true,
      populate: { path: 'branch', select: 'name address city' }
    };




    const result = await Doctor.paginate(query, options);
    res.status(200).json({
      success: true,
      data: result
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};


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



exports.show = async (req, res) => {
  try {
    const doctor = await Doctor.findById(req.params.id)
      .populate('branch_id', 'name address city state pinCode')
      .populate('hospital_id', 'name email phone')
      .populate('apponitment', 'appointmentDateTime appointmentTime reason notes status createdAt')
      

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










exports.doctorByShowLeave = async (req, res) => {
  try {
    const doctorId = req.params.doctorId;

    const doctor = await Doctor.findById(doctorId)
      .select("name leaveDates leaveRanges weeklyLeave");

    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: "Doctor not found"
      });
    }

    res.status(200).json({
      success: true,
      data: {
        doctorId: doctorId,
        doctorName: doctor.name,
        leaveDates: doctor.leaveDates,       // single day leaves
        leaveRanges: doctor.leaveRanges,     // multi day leaves
        weeklyLeave: doctor.weeklyLeave      // weekly pattern
      }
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
    await Doctor.findByIdAndDelete(req.params.id)

    res.status(200).json({
      success: true,
      message: "Doctor is delete successsfully"
    })

  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    })
  }
}





exports.getAppointmentDateByDoctorSlot = async (req, res) => {
  try {
    const doctor = await Doctor.findById(req.params.id);

    if (!doctor) {
      return res.status(404).json({ success: false, message: "Doctor not found" });
    }

    const { appointmentDate } = req.query;

    if (!appointmentDate) {
      return res.status(400).json({ success: false, message: "Appointment date is required" });
    }

    // 🗓 Determine weekday name
    const matchedDay = new Date(appointmentDate)
      .toLocaleDateString("en-US", { weekday: "long" })
      .toLowerCase();

    // Doctor basic data - convert to plain object
    const doctorFiled = {
      _id: doctor._id,
      name: doctor.name,
      leaveDates: doctor.leaveDates || [],
      leaveRanges: doctor.leaveRanges || [],
      weeklyLeave: doctor.weeklyLeave || {},
    };

    // -------------------- WEEKLY LEAVE CHECK --------------------
    if (doctor.weeklyLeave?.[matchedDay] === true) {
      return res.status(200).json({
        success: true,
        appointmentDate,
        matchedDay,
        isDoctorLeave: true,
        message: `Doctor is on weekly leave (${matchedDay})`,
        daySlots: [],
        data: doctorFiled,
      });
    }

    // -------------------- SINGLE DAY LEAVE --------------------
    const isSingleLeave = doctor.leaveDates?.some(
      (l) => l.date === appointmentDate && l.isLeaved === true
    );

    if (isSingleLeave) {
      return res.status(200).json({
        success: true,
        appointmentDate,
        matchedDay,
        isDoctorLeave: true,
        message: "Doctor is on leave this day",
        daySlots: [],
        data: doctorFiled,
      });
    }

    // -------------------- RANGE LEAVE --------------------
    const inRangeLeave = doctor.leaveRanges?.some(
      (r) => appointmentDate >= r.start && appointmentDate <= r.end
    );

    if (inRangeLeave) {
      return res.status(200).json({
        success: true,
        appointmentDate,
        matchedDay,
        isDoctorLeave: true,
        message: "Doctor is on leave this day",
        daySlots: [],
        data: doctorFiled,
      });
    }

    // -------------------- FETCH WEEKLY SLOTS --------------------
    const weeklyDay = doctor.weeklySlots?.[matchedDay];

    if (!weeklyDay || !weeklyDay.isActive) {
      return res.status(200).json({
        success: true,
        appointmentDate,
        matchedDay,
        isDoctorLeave: false,
        message: `No slots available on ${matchedDay}`,
        daySlots: [],
        data: doctorFiled,
      });
    }

    // Convert slots to plain objects
    const selectedDaySlots = Array.isArray(weeklyDay.slots)
      ? weeklyDay.slots.map(slot => ({
        from: slot.from,
        to: slot.to,
        isBooked: false // Default value
      }))
      : [];

    if (selectedDaySlots.length === 0) {
      return res.status(200).json({
        success: true,
        appointmentDate,
        matchedDay,
        isDoctorLeave: false,
        message: `No time slots defined for ${matchedDay}`,
        daySlots: [],
        data: doctorFiled,
      });
    }

    // -------------------- GET BOOKED APPOINTMENTS --------------------
    // FRONTEND से आने वाली date (YYYY-MM-DD)
    const selectedDate = appointmentDate;

    // -------------------------
    // FIX 1: Convert to IST day range
    // -------------------------
    const dayStart = moment.tz(selectedDate + " 00:00", "YYYY-MM-DD HH:mm", "Asia/Kolkata").toDate();
    const dayEnd = moment.tz(selectedDate + " 23:59", "YYYY-MM-DD HH:mm", "Asia/Kolkata").toDate();

    console.log("🔍 Searching appointments between:", dayStart, "→", dayEnd);

    // -------------------------
    // FETCH APPOINTMENTS PROPERLY
    // -------------------------
    const bookedAppointments = await Appointment.find({
      doctor: doctor._id,
      appointmentDateTime: { $gte: dayStart, $lte: dayEnd },
      status: { $in: ["processing", "scheduled", "completed"] }
    }).lean();

    console.log("🟦 Booked appointments found:", bookedAppointments.length);

    // -------------------------
    // FIX 2: Extract HH:mm from appointmentDateTime
    // -------------------------
    const bookedTimes = bookedAppointments.map(app => {
      return moment(app.appointmentDateTime).tz("Asia/Kolkata").format("HH:mm");
    });

    console.log("🟩 BookedTimes:", bookedTimes);

    // -------------------------
    // FIX 3: Mark slots as booked
    // -------------------------
    const processedSlots = selectedDaySlots.map(slot => {
      const slotTime = slot.from; // example "14:00"

      const isBooked = bookedTimes.includes(slotTime);

      console.log(`⏱ Slot ${slotTime}:`, isBooked ? "BOOKED" : "FREE");

      return {
        from: slot.from,
        to: slot.to,
        isBooked
      };
    });

    // -------------------------
    // FINAL RESPONSE
    // -------------------------
    return res.status(200).json({
      success: true,
      appointmentDate,
      matchedDay,
      isDoctorLeave: false,
      message: "Slots fetched successfully",
      daySlots: {
        isActive: true,
        slots: processedSlots
      },
      data: doctorFiled,
    });

  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};



