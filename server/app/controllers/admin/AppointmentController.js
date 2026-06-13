const Appointment = require('../../models/Appointment');
const Hospital = require('../../models/Hospital');
const Notification = require('../../models/Notification');
const Patient = require('../../models/Patient');
const User = require('../../models/User');
const Doctor = require('../../models/Doctor')
const moment = require('moment');
const mongoose = require('mongoose')



// Get all appointments with pagination
exports.index = async (req, res) => {
  try {
    // Pagination options
    const options = {
      page: parseInt(req.query.page, 10) || 1,
      limit: parseInt(req.query.limit, 10) || 10,
      sort: { createdAt:-1,appointmentDateTime: -1 },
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
      lean: true
    };

    // Filter options
    const query = {};


    if (req.query.status) {
      const statuses = req.query.status.split(',');
      const validStatuses = ['scheduled', 'completed', 'cancelled', 'no-show'];
      const filteredStatuses = statuses.filter(status => validStatuses.includes(status));

      if (filteredStatuses.length > 0) {
        query.status = filteredStatuses.length === 1 ? filteredStatuses[0] : { $in: filteredStatuses };
      }
    }


    if (req.query.dateFrom && req.query.dateTo) {
      const startDate = new Date(req.query.dateFrom);
      const endDate = new Date(req.query.dateTo);
      endDate.setHours(23, 59, 59, 999);

      if (!isNaN(startDate.getTime()) && !isNaN(endDate.getTime())) {
        query.appointmentDateTime = {
          $gte: startDate,
          $lte: endDate
        };
      }
    }


    if (req.query.date) {
      const date = new Date(req.query.date);
      if (!isNaN(date.getTime())) {
        const startOfDay = new Date(date);
        startOfDay.setHours(0, 0, 0, 0);
        const endOfDay = new Date(date);
        endOfDay.setHours(23, 59, 59, 999);

        query.appointmentDateTime = {
          $gte: startOfDay,
          $lte: endOfDay
        };
      }
    }


    if (req.query.hospital) {
      query.hospital = req.query.hospital;
    }


    if (req.query.branch) {
      query.branch = req.query.branch;
    }


    if (req.query.doctor) {
      query.doctor = req.query.doctor;
    }


    if (req.query.patient) {
      const patients = await Patient.find({
        $or: [
          { name: { $regex: req.query.patient, $options: 'i' } },
          { phone: { $regex: req.query.patient, $options: 'i' } }
        ]
      }).select('_id').lean();

      if (patients.length > 0) {
        query.patient_id = { $in: patients.map(p => p._id) };
      } else {

        return res.status(200).json({
          success: true,
          data: {
            docs: [],
            totalDocs: 0,
            limit: options.limit,
            totalPages: 0,
            page: options.page,
            pagingCounter: 1,
            hasPrevPage: false,
            hasNextPage: false,
            prevPage: null,
            nextPage: null
          }
        });
      }
    }

    const result = await Appointment.paginate(query, options);


    const formattedDocs = result.docs.map(appointment => {
      const appointmentDate = new Date(appointment.appointmentDateTime);

      return {
        ...appointment,

   
        formattedAppointmentTime: moment(appointmentDate).format('hh:mm A'),
       
      };
    });

    res.status(200).json({
      success: true,
      data: {
        ...result,
        docs: formattedDocs
      }
    });
  } catch (error) {
    console.error('Appointment index error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
};

// Get single appointment
exports.show = async (req, res) => {
  try {
    const appointment = await Appointment.findById(req.params.id)
      .populate('patient')
      .populate('hospital', 'name address city state')
      .populate('branch', 'name')
      .populate('doctorId','name  ')


      .lean()

    if (!appointment) {
      return res.status(404).json({ success: false, message: 'Appointment not found' });
    }

     if (appointment.appointmentDateTime) {
      appointment.formattedAppointmentDate = moment(appointment.appointmentDateTime).format('DD MMM YYYY');
      appointment.formattedAppointmentTime = moment(appointment.appointmentDateTime).format('hh:mm A');
    }

    res.status(200).json({ success: true, data: appointment });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};





// exports.store = async (req, res) => {
//   try {
//     // ----------------- EXTRACT BODY -----------------
//     const {
//       patientName,
//       patientGender,
//       patientAge,
//       phone,
//       patientLocation,
//       hospital,
//       branch,
//       doctor,
//       appointmentDateTime,
//       appointmentTime,
//       reason,
//       notes,
//       status,
//     } = req.body;

//     // ----------------- VALIDATE REQUIRED FIELDS -----------------
//     if (!patientName || !phone || !appointmentDateTime || !appointmentTime || !reason) {
//       return res.status(400).json({
//         success: false,
//         message: "Missing required fields (name, phone, appointment datetime, reason)",
//       });
//     }

//     let patient_id = null;

//     // ----------------- CASE 1: patientName IS OBJECTID -----------------
//     if (mongoose.Types.ObjectId.isValid(patientName)) {
//       const existingPatient = await Patient.findById(patientName);

//       if (existingPatient) {
//         patient_id = existingPatient._id;

//         existingPatient.phone = phone || existingPatient.phone;
//         existingPatient.age = patientAge || existingPatient.age;
//         existingPatient.gender = patientGender || existingPatient.gender;
//         existingPatient.location = patientLocation || existingPatient.location;

//         await existingPatient.save();
//       }
//     }

//     // ----------------- CASE 2: FIND PATIENT BY PHONE -----------------
//     if (!patient_id) {
//       let existingPatient = await Patient.findOne({ phone });

//       if (existingPatient) {
//         patient_id = existingPatient._id;

//         existingPatient.name = patientName || existingPatient.name;
//         existingPatient.age = patientAge || existingPatient.age;
//         existingPatient.gender = patientGender || existingPatient.gender;
//         existingPatient.location = patientLocation || existingPatient.location;

//         await existingPatient.save();
//       } else {
//         // ----------------- CASE 3: CREATE NEW PATIENT -----------------
//         const newPatient = new Patient({
//           name: patientName || "Unknown",
//           phone: phone || "",
//           age: patientAge || null,
//           gender: patientGender || "Not Specified",
//           location: patientLocation || "Not Provided",
//         });

//         await newPatient.save();
//         patient_id = newPatient._id;
//       }
//     }

//     // ----------------- CREATE OR UPDATE USER -----------------
//     let user = await User.findOne({ phone });

//     if (!user) {
//       user = new User({
//         name: patientName || "User",
//         phone,
      
//         username: phone,
//         role: "User",
//       });
//       await user.save();
//     }

//     // ----------------- COMBINE DATE + TIME -----------------
//     const dateObj = new Date(appointmentDateTime);
//     const [hour, minute] = appointmentTime.split(":");
//     dateObj.setHours(parseInt(hour), parseInt(minute), 0, 0);

//     // store appointmentTime separately as string
//     const appointmentTimeDate = new Date(appointmentDateTime);
//     appointmentTimeDate.setHours(parseInt(hour), parseInt(minute), 0, 0);

//     // ----------------- DUPLICATE CHECK: SAME DOCTOR SAME TIME -----------------
//     const slotTaken = await Appointment.findOne({
//       doctor,
//       appointmentDateTime: dateObj,
//       status: { $in: ["scheduled", "completed", "processing"] },
//     });

//     if (slotTaken) {
//       return res.status(400).json({
//         success: false,
//         message: "This time slot is already booked. Please choose another time.",
//       });
//     }

//     // ----------------- DUPLICATE CHECK: SAME PATIENT SAME DAY -----------------
//     const startOfDay = new Date(dateObj);
//     startOfDay.setHours(0, 0, 0, 0);

//     const endOfDay = new Date(dateObj);
//     endOfDay.setHours(23, 59, 59, 999);

//     const patientBookedSameDay = await Appointment.findOne({
//       patient_id,
//       appointmentDateTime: { $gte: startOfDay, $lte: endOfDay },
//       status: { $in: ["scheduled", "completed", "processing"] },
//     });

//     if (patientBookedSameDay) {
//       return res.status(400).json({
//         success: false,
//         message: "Patient already has an appointment on this date.",
//       });
//     }

//     // ----------------- CREATE APPOINTMENT -----------------
//     const appointment = new Appointment({
//       patient_id,
//       user_id: user._id,
//       hospital,
//       branch,
//       doctor,
//       appointmentDateTime: dateObj,
//       appointmentTime: appointmentTimeDate,
//       reason,
//       notes: notes || "",
//       status: status || "scheduled",
//       createdBy: req.user?._id || null,
//     });

//     const saved = await appointment.save();

//       // ----------------- 🔥 UPDATE SLOT isBooked = true -----------------
//     try {
//       const dayName = new Date(appointmentDateTime)
//         .toLocaleDateString("en-US", { weekday: "long" })
//         .toLowerCase();

//       // format "HH:mm"
//       const formattedTime =
//         appointmentTime.split(":")[0].padStart(2, "0") +
//         ":" +
//         appointmentTime.split(":")[1].padStart(2, "0");

//       const docData = await Doctor.findById(doctor);

//       if (docData?.weeklySlots?.[dayName]?.slots) {
//         const daySlots = docData.weeklySlots[dayName].slots;

//         const slotIndex = daySlots.findIndex(s => s.from === formattedTime);

//         if (slotIndex !== -1) {
//           docData.weeklySlots[dayName].slots[slotIndex].isBooked = true;
//           await docData.save();
//         }
//       }
//     } catch (slotErr) {
//       console.log("Slot update error:", slotErr);
//     }

//     // ----------------- NOTIFICATION -----------------
//     const notification = new Notification({
//       title: "Appointment Created",
//       message: `Your appointment is scheduled on ${moment(saved.appointmentDateTime).format(
//         "DD-MM-YYYY hh:mm A"
//       )}`,
//       type: "appointment",
//       user: user._id,
//       appointment: saved._id,
//     });

//     await notification.save();

//     // ----------------- POPULATE DATA BEFORE SEND -----------------
//     const populated = await Appointment.findById(saved._id)
//       .populate("patient")
//       .populate("hospital")
//       .populate("branch")
//       .populate("doctor")
//       .populate("user_id");

//     return res.status(201).json({
//       success: true,
//       message: "Appointment created successfully",
//       data: populated,
//     });
//   } catch (error) {
//     console.error("Appointment Store Error:", error);

//     if (error.code === 11000) {
//       return res.status(400).json({
//         success: false,
//         message: "This time slot is already booked.",
//       });
//     }

//     return res.status(500).json({
//       success: false,
//       message: "Server error",
//       error: error.message,
//     });
//   }
// };


exports.store = async (req, res) => {
  try {
    // ----------------- EXTRACT BODY -----------------
    const {
      patientName,
      patientGender,
      patientAge,
      phone,
      patientLocation,
      hospital,
      branch,
      doctor,
      appointmentDateTime,
      appointmentTime,
      reason,
      notes,
      status,
    } = req.body;

    // ----------------- VALIDATE REQUIRED FIELDS -----------------
    if (!patientName || !phone || !appointmentDateTime || !appointmentTime || !reason) {
      return res.status(400).json({
        success: false,
        message: "Missing required fields (name, phone, appointment datetime, reason)",
      });
    }

    let patient_id = null;

    // ----------------- CASE 1: patientName IS OBJECTID -----------------
    if (mongoose.Types.ObjectId.isValid(patientName)) {
      const existingPatient = await Patient.findById(patientName);

      if (existingPatient) {
        patient_id = existingPatient._id;

        existingPatient.phone = phone || existingPatient.phone;
        existingPatient.age = patientAge || existingPatient.age;
        existingPatient.gender = patientGender || existingPatient.gender;
        existingPatient.location = patientLocation || existingPatient.location;

        await existingPatient.save();
      }
    }

    // ----------------- CASE 2: FIND PATIENT BY PHONE -----------------
    if (!patient_id) {
      let existingPatient = await Patient.findOne({ phone });

      if (existingPatient) {
        patient_id = existingPatient._id;

        existingPatient.name = patientName || existingPatient.name;
        existingPatient.age = patientAge || existingPatient.age;
        existingPatient.gender = patientGender || existingPatient.gender;
        existingPatient.location = patientLocation || existingPatient.location;

        await existingPatient.save();
      } else {
        // ----------------- CASE 3: CREATE NEW PATIENT -----------------
        const newPatient = new Patient({
          name: patientName || "Unknown",
          phone: phone || "",
          age: patientAge || null,
          gender: patientGender || "Not Specified",
          location: patientLocation || "Not Provided",
        });

        await newPatient.save();
        patient_id = newPatient._id;
      }
    }

    // ----------------- CREATE OR UPDATE USER -----------------
    let user = await User.findOne({ phone });

    if (!user) {
      user = new User({
        name: patientName || "User",
        phone,
        username: phone,
        role: "User",
      });
      await user.save();
    }

    // ----------------- COMBINE DATE + TIME -----------------
    const dateObj = new Date(appointmentDateTime);
    const [hour, minute] = appointmentTime.split(":");
    dateObj.setHours(parseInt(hour), parseInt(minute), 0, 0);

    const appointmentTimeDate = new Date(appointmentDateTime);
    appointmentTimeDate.setHours(parseInt(hour), parseInt(minute), 0, 0);

    // ----------------- 🔥 DOCTOR LEAVE VALIDATION -----------------
    const doc = await Doctor.findById(doctor);
    if (!doc) {
      return res.status(404).json({ success: false, message: "Doctor not found" });
    }

    const appointmentDateOnly = appointmentDateTime.split("T")[0];
    const appointmentDay = new Date(appointmentDateTime)
      .toLocaleDateString("en-US", { weekday: "long" })
      .toLowerCase();

    // --- 1️⃣ WEEKLY LEAVE CHECK ---
    if (doc.weeklyLeave?.[appointmentDay] === true) {
      return res.status(400).json({
        success: false,
        message: `Doctor is not available on ${appointmentDay}.`,
      });
    }

    // --- 2️⃣ RANGE LEAVE CHECK ---
    if (doc.leaveRanges?.length) {
      const appointmentDateMs = new Date(appointmentDateOnly).getTime();

      for (const range of doc.leaveRanges) {
        const start = new Date(range.start).getTime();
        const end = new Date(range.end).getTime();

        if (appointmentDateMs >= start && appointmentDateMs <= end) {
          return res.status(400).json({
            success: false,
            message: `Doctor is on leave from ${range.start} to ${range.end}.`,
          });
        }
      }
    }

    // --- 3️⃣ DAILY LEAVE CHECK ---
    if (doc.leaveDates?.length) {
      for (const leave of doc.leaveDates) {
        if (leave.date === appointmentDateOnly && leave.isFullDay === true) {
          return res.status(400).json({
            success: false,
            message: "Doctor is on full-day leave.",
          });
        }

        if (leave.date === appointmentDateOnly && leave.isFullDay === false) {
          const leaveStart = leave.from; // HH:mm
          const leaveEnd = leave.to;     // HH:mm
          const apptTime = appointmentTime;

          if (apptTime >= leaveStart && apptTime <= leaveEnd) {
            return res.status(400).json({
              success: false,
              message: `Doctor is on leave between ${leaveStart} and ${leaveEnd}.`,
            });
          }
        }
      }
    }

    // ----------------- DUPLICATE CHECK: SAME DOCTOR SAME TIME -----------------
    const slotTaken = await Appointment.findOne({
      doctor,
      appointmentDateTime: dateObj,
      status: { $in: ["scheduled", "completed", "processing"] },
    });

    if (slotTaken) {
      return res.status(400).json({
        success: false,
        message: "This time slot is already booked. Please choose another time.",
      });
    }

    // ----------------- DUPLICATE CHECK: SAME PATIENT SAME DAY -----------------
    const startOfDay = new Date(dateObj);
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(dateObj);
    endOfDay.setHours(23, 59, 59, 999);

    const patientBookedSameDay = await Appointment.findOne({
      patient_id,
      appointmentDateTime: { $gte: startOfDay, $lte: endOfDay },
      status: { $in: ["scheduled", "completed", "processing"] },
    });

    if (patientBookedSameDay) {
      return res.status(400).json({
        success: false,
        message: "Patient already has an appointment on this date.",
      });
    }

    // ----------------- CREATE APPOINTMENT -----------------
    const appointment = new Appointment({
      patient_id,
      user_id: user._id,
      hospital,
      branch,
      doctor,
      appointmentDateTime: dateObj,
      appointmentTime: appointmentTimeDate,
      reason,
      notes: notes || "",
      status: status || "scheduled",
      createdBy: req.user?._id || null,
    });

    const saved = await appointment.save();

    // ----------------- UPDATE SLOT -----------------
    try {
  const dayName = new Date(appointmentDateTime)
    .toLocaleDateString("en-US", { weekday: "long" })
    .toLowerCase();

  const formattedTime =
    appointmentTime.split(":")[0].padStart(2, "0") +
    ":" +
    appointmentTime.split(":")[1].padStart(2, "0");

  const docData = await Doctor.findById(doctor);

  if (docData?.weeklySlots?.[dayName]?.slots) {
    const daySlots = docData.weeklySlots[dayName].slots;

    const slotIndex = daySlots.findIndex(s => s.from === formattedTime);

    if (slotIndex !== -1) {
      // 🎯 Appointment wali date store karo
      const appointmentDateOnly =
        new Date(appointmentDateTime).toISOString().split("T")[0];

      docData.weeklySlots[dayName].slots[slotIndex].isBooked = true;
      docData.weeklySlots[dayName].slots[slotIndex].date = appointmentDateOnly;

      await docData.save();
    }
  }
} catch (slotErr) {
  console.log("Slot update error:", slotErr);
}


    // ----------------- NOTIFICATION -----------------
    const notification = new Notification({
      title: "Appointment Created",
      message: `Your appointment is scheduled on ${moment(saved.appointmentDateTime).format(
        "DD-MM-YYYY hh:mm A"
      )}`,
      type: "appointment",
      user: user._id,
      appointment: saved._id,
    });

    await notification.save();

    // ----------------- POPULATE -----------------
    const populated = await Appointment.findById(saved._id)
      .populate("patient")
      .populate("hospital")
      .populate("branch")
      .populate("doctor")
      .populate("user_id");

    return res.status(201).json({
      success: true,
      message: "Appointment created successfully",
      data: populated,
    });

  } catch (error) {
    console.error("Appointment Store Error:", error);

    if (error.code === 11000) {
      return res.status(400).json({
        success: false,
        message: "This time slot is already booked.",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message,
    });
  }
};





exports.getAppointments = async (req, res) => {
  try {
    const { patient, date, sort } = req.query;

    const query = {};

    // FILTER BY PATIENT
    if (patient) {
      query.patient = patient;
    }

    // FILTER BY DATE — final version
    if (date) {
      const startOfDay = new Date(date + "T00:00:00.000Z");
      const endOfDay = new Date(date + "T23:59:59.999Z");

      query.appointmentDateTime = {
        $gte: startOfDay,
        $lte: endOfDay,
      };
    }

    // SORTING
    let sortQuery = {};

    if (sort) {
      sort.split(",").forEach((item) => {
        const [field, order] = item.split(":");
        sortQuery[field] = parseInt(order) || -1;
      });
    } else {
      sortQuery = { appointmentDateTime: -1, createdAt: -1 };
    }

    // DATABASE QUERY
    const appointments = await Appointment.find(query)
      .populate("patient", "name phone email")
      .populate("doctor", "name specialization")
      .populate("hospital", "name")
      .sort(sortQuery);

    res.status(200).json({
      success: true,
      data: appointments,
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};





exports.update = async (req, res) => {
  try {
    const appointment = await Appointment.findById(req.params.id);
    if (!appointment) {
      return res.status(404).json({ success: false, message: "Appointment not found" });
    }

    const doctorId = req.body.doctor || appointment.doctor;
    const doctor = await Doctor.findById(doctorId);
    if (!doctor) {
      return res.status(404).json({ success: false, message: "Doctor not found" });
    }

    // ----------------- NEW DATE + TIME -----------------
    const newDateObj = new Date(req.body.appointmentDateTime || appointment.appointmentDateTime);

    const appointmentDateOnly = newDateObj.toISOString().split("T")[0];  // "2025-12-10"
    const newDayName = newDateObj.toLocaleDateString("en-US", { weekday: "long" }).toLowerCase();
    const newTime = newDateObj.toTimeString().slice(0, 5); // "14:30"

    // =======================================================================
    //                     🔥 DOCTOR LEAVE VALIDATION 🔥
    // =======================================================================

    // ------------ 1️⃣ WEEKLY LEAVE ---------------
    if (doctor.weeklyLeave?.[newDayName] === true) {
      return res.status(400).json({
        success: false,
        message: `Doctor not available on ${newDayName}`
      });
    }

    // ------------ 2️⃣ RANGE LEAVE (start → end) -----------
    for (const range of doctor.leaveRanges || []) {
      const start = new Date(range.start + "T00:00:00").getTime();
      const end = new Date(range.end + "T23:59:59").getTime();
      const apptMS = newDateObj.getTime();

      if (apptMS >= start && apptMS <= end) {
        return res.status(400).json({
          success: false,
          message: `Doctor on leave from ${range.start} to ${range.end}`
        });
      }
    }

    // ------------ 3️⃣ FULL-DAY & PARTIAL-DAY LEAVE ----------
    for (const leave of doctor.leaveDates || []) {

      // Convert leave.date to same format as appointment date
      const leaveDateOnly = leave.date.split("T")[0] || leave.date;  // ensures "YYYY-MM-DD"

      if (leaveDateOnly === appointmentDateOnly) {

        // -------- FULL DAY LEAVE --------
        if (leave.isFullDay === true) {
          return res.status(400).json({
            success: false,
            message: `Doctor on full-day leave on ${leave.date}`
          });
        }

        // -------- PARTIAL DAY LEAVE --------
        if (leave.isFullDay === false) {
          if (newTime >= leave.from && newTime <= leave.to) {
            return res.status(400).json({
              success: false,
              message: `Doctor on leave between ${leave.from} and ${leave.to}`
            });
          }
        }
      }
    }

    // =======================================================================
    //            ✔ IF CODE REACHED HERE → DOCTOR IS AVAILABLE
    // =======================================================================

    // OLD DATE + TIME
    const oldDateObj = new Date(appointment.appointmentDateTime);
    const oldDayName = oldDateObj.toLocaleDateString("en-US", { weekday: "long" }).toLowerCase();
    const oldTime = oldDateObj.toTimeString().slice(0, 5);

    // ---------------- UPDATE APPOINTMENT -----------------
    const updatedAppointment = await Appointment.findByIdAndUpdate(
      req.params.id,
      { ...req.body, updatedAt: Date.now() },
      { new: true, runValidators: true }
    )
      .populate("patient hospital branch doctor user_id");

    // ---------------- SLOT UPDATE -----------------
    if (doctor.weeklySlots) {

      // Free old slot
      const oldSlots = doctor.weeklySlots?.[oldDayName]?.slots;
      if (oldSlots) {
        const idx = oldSlots.findIndex(s => s.from === oldTime);
        if (idx !== -1) {
          oldSlots[idx].isBooked = false;
          oldSlots[idx].date = null;
        }
      }

      // Book new slot
      const newSlots = doctor.weeklySlots?.[newDayName]?.slots;
      if (newSlots) {
        const idx2 = newSlots.findIndex(s => s.from === newTime);
        if (idx2 !== -1) {
          newSlots[idx2].isBooked = true;
          newSlots[idx2].date = appointmentDateOnly;
        }
      }

      await doctor.save();
    }

    return res.status(200).json({
      success: true,
      message: "Appointment updated successfully",
      data: updatedAppointment
    });

  } catch (error) {
    console.log("Update Error:", error);
    return res.status(500).json({ success: false, message: "Server error", error: error.message });
  }
};



exports.destroy = async (req, res) => {
  try {
    const appointment = await Appointment.findById(req.params.id);

    if (!appointment) {
      return res.status(404).json({ success: false, message: 'Appointment not found' });
    }

    await Appointment.findByIdAndDelete(req.params.id);

    res.status(200).json({ success: true, message: 'Appointment deleted successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};

// Update appointment status
exports.updateStatus = async (req, res) => {
  try {
    const { status } = req.body;

    if (!status || !['scheduled', 'completed', 'cancelled', 'no-show','processing'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid status value' });
    }

    const appointment = await Appointment.findById(req.params.id);

    if (!appointment) {
      return res.status(404).json({ success: false, message: 'Appointment not found' });
    }

    appointment.status = status;
    appointment.updatedAt = Date.now();
    await appointment.save();

    res.status(200).json({
      success: true,
      data: appointment,
      message: 'Appointment status updated successfully'
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};

// Get appointment counts by status
exports.getStatusCounts = async (req, res) => {
  try {
    const counts = await Appointment.aggregate([
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 }
        }
      }
    ]);

    // Format the results
    const formattedCounts = {
      scheduled: 0,
      completed: 0,
      cancelled: 0,
      'no-show': 0
    };

    counts.forEach(item => {
      formattedCounts[item._id] = item.count;
    });

    res.status(200).json({ success: true, data: formattedCounts });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};