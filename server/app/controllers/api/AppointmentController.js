const Appointment = require("../../models/Appointment");
const moment = require('moment');
const User = require("../../models/User");
const Patient = require("../../models/Patient");
const Notification = require("../../models/Notification");
const mongoose= require('mongoose');
const Branch = require("../../models/Branch");



exports.index = async (req, res) => {
    try {
        const type =req.query.type || 'all';

        let query={};
        if(type!=='all'){
          if(type == 'past'){
            query.appointmentDateTime = {$lt: new Date()}
          }
          if(type== 'upcoming'){
            query.appointmentDateTime = {$gt: new Date()}
          }
        }

        if(req.query.status !== "processing"){
          query.status =req.query.status
        }
       
        const appointments = await Appointment.find(
            query
        ).paginate({
            page: parseInt(req.query.page, 10) || 1,
            limit: parseInt(req.query.limit, 10) || 10,
            populate: ['hospital'],
            lean: true
        })
    
        for (let appointment of appointments.docs) {
            // Convert time to a readable format (10:00 AM)
            appointment.fappointmentDateTime = moment(appointment.appointmentDateTime).format('h:mm a');
            // get date like 22 
            appointment.appointmentDate = moment(appointment.appointmentDateTime).format('DD')
            appointment.appointmentMonth = moment(appointment.appointmentDateTime).format('MMM')
            appointment.speciality='Cardiologist • City Clinic'

        }
        res.status(200).json({
            success: true,
            data: appointments,
            hospital:req.user.hospital
        })
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Server error',
            error: error.message
        })
    }
}



exports.show = async (req, res) => {
    try {
        const appointment = await Appointment.findById(
            req.params.id
        ).populate('patient_id')
        .populate('hospital')
        .populate('branch')
        .populate('doctor')
        .populate('user_id');

        if (!appointment) {
            return res.status(404).json({
                success: false,
                message: 'Appointment not found'
            });
        }

        // Convert time to a readable format (10:00 AM)
        appointment.fappointmentDateTime = moment(appointment.appointmentDateTime).format('h:mm a');
        // get date like 22 
        appointment.appointmentDate = moment(appointment.appointmentDateTime).format('DD')
        appointment.appointmentMonth = moment(appointment.appointmentDateTime).format('MMM')
        appointment.speciality='Cardiologist • City Clinic'

        res.status(200).json({
            success: true,
            data: appointment
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Server error',
            error: error.message
        });
    }
}

exports.store = async (req, res) => {
  try {
    // ✅ Validate required fields
    const requiredFields = [
      'patientName',
      'phone',
      'hospital',
      'branch',
      'doctor',
      'appointmentDateTime',
      'appointmentTime',
      'reason'
    ];

    const missingFields = requiredFields.filter(field => !req.body[field]);
    // if (missingFields.length > 0) {
    //   return res.status(400).json({
    //     success: false,
    //     message: `Missing required fields: ${missingFields.join(', ')}`
    //   });
    // }

    // ✅ Extract data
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
      status
    } = req.body;

    let patient_id = null;

    // ✅ If patientName is an ObjectId, it’s actually a patient ID
    if (mongoose.Types.ObjectId.isValid(patientName)) {
      const existingPatient = await Patient.findById(patientName);
      if (existingPatient) {
        patient_id = existingPatient._id;
        existingPatient.phone = phone;
        existingPatient.age = patientAge;
        existingPatient.gender = patientGender;
        existingPatient.location = patientLocation;
        await existingPatient.save();
      }
    }

    // ✅ If not found, search or create patient by phone
    if (!patient_id) {
      let existingPatient = await Patient.findOne({ phone });
      if (existingPatient) {
        patient_id = existingPatient._id;
        existingPatient.name = patientName;
        existingPatient.age = patientAge;
        existingPatient.gender = patientGender;
        existingPatient.location = patientLocation;
        await existingPatient.save();
      } else {
        const newPatient = new Patient({
          name: patientName,
          phone,
          age: patientAge,
          gender: patientGender,
          location: patientLocation
        });
        await newPatient.save();
        patient_id = newPatient._id;
      }
    }

    // ✅ Find or create user
    let user = await User.findOne({ phone });
    if (!user) {
      user = new User({
        name: patientName,
        phone,
        username: phone,
        role: 'User'
      });
      await user.save();
    }

    // ✅ Combine date & time properly
    const combinedDateTime = new Date(appointmentDateTime);
    const [hours, minutes] = appointmentTime.split(':');
    combinedDateTime.setHours(parseInt(hours), parseInt(minutes), 0, 0);

    // ✅ Convert "09:30" -> Date object (for appointmentTime field)
    const appointmentTimeDate = new Date(appointmentDateTime);
    appointmentTimeDate.setHours(parseInt(hours), parseInt(minutes), 0, 0);

    // ✅ Check for duplicate appointment
    const existingAppointment = await Appointment.findOne({
      patient_id,
      doctor,
      appointmentDateTime: combinedDateTime,
      status: { $in: ['processing','scheduled', 'completed'] }
    });

    if (existingAppointment) {
      return res.status(400).json({
        success: false,
        message: 'Appointment already exists for this patient, doctor, and time'
      });
    }

    // ✅ Create new appointment
    const appointment = new Appointment({
      patient_id,
      user_id: user._id,
      hospital,
      branch,
      doctor,
      appointmentDateTime: combinedDateTime,
      appointmentTime: appointmentTimeDate, // ✅ fixed: now it's a Date
      reason,
      notes: notes || '',
      status: status || 'scheduled',
      createdBy: req.user?._id || null
    });

    const savedAppointment = await appointment.save();

    // ✅ Create notification
    const notification = new Notification({
      title: 'Appointment Created',
      message: `You have a new appointment scheduled on ${moment(savedAppointment.appointmentDateTime).format('DD-MM-YYYY hh:mm A')}`,
      type: 'appointment',
      user: user._id,
      appointment: savedAppointment._id
    });
    await notification.save();

    // ✅ Populate response
    const populatedAppointment = await Appointment.findById(savedAppointment._id)
      .populate('patient_id')
      .populate('hospital')
      .populate('branch')
      .populate('doctor')
      .populate('user_id');

    res.status(201).json({
      success: true,
      message: 'Appointment created successfully',
      data: populatedAppointment
    });

  } catch (error) {
    console.error('Appointment store error:', error);

    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map(val => val.message);
      return res.status(400).json({
        success: false,
        message: messages.join(', ')
      });
    }

    if (error.code === 11000) {
      return res.status(400).json({
        success: false,
        message: 'Duplicate appointment found'
      });
    }

    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
};

 
// GET: Find hospitals within a given radius (default 50 km)
// exports.nearByHospitals = async (req, res) => {
//   try {
//     const { latitude, longitude, radius = 50 } = req.query;

//     if (!latitude || !longitude) {
//       return res.status(400).json({
//         success: false,
//         message: 'Latitude and longitude are required'
//       });
//     }

//     const radiusInMeters = parseFloat(radius) * 1000;

//     const nearbyBranches = await Branch.aggregate([
//       {
//         $geoNear: {
//           near: { type: 'Point', coordinates: [parseFloat(longitude), parseFloat(latitude)] },
//           distanceField: 'distance',
//           spherical: true,
//           maxDistance: radiusInMeters
//         }
//       },
//       {
//         $lookup: {
//           from: 'hospitals',
//           localField: 'hospital_id',
//           foreignField: '_id',
//           as: 'hospital'
//         }
//       },
//       { $unwind: '$hospital' },
//       {
//         $project: {
//           _id: 0,
//           'hospital._id': 1,
//           'hospital.name': 1,
//           distance: { $round: [{ $divide: ['$distance', 1000] }, 2] } // meters → km
//         }
//       }
//     ]);

//     // Remove duplicates (same hospital, multiple branches)
//     const uniqueHospitals = Array.from(
//       new Map(
//         nearbyBranches.map(b => [b.hospital._id.toString(), {
//           hospitalId: b.hospital._id,
//           hospitalName: b.hospital.name,
//           distance: b.distance
//         }])
//       ).values()
//     );

//     res.status(200).json({
//       success: true,
//       radius: `${radius} km`,
//       totalHospitals: uniqueHospitals.length,
//       data: uniqueHospitals
//     });
//   } catch (error) {
//     console.error('Error fetching nearby hospitals:', error);
//     res.status(500).json({
//       success: false,
//       message: error.message
//     });
//   }
// };


exports.nearByHospitals = async (req, res) => {
  try {
    const { latitude, longitude, radius = 50 } = req.query;

    if (!latitude || !longitude) {
      return res.status(400).json({
        success: false,
        message: 'Latitude and longitude are required'
      });
    }

    const lat = parseFloat(latitude);
    const lon = parseFloat(longitude);
    const radiusInKm = parseFloat(radius);

    // Get all branches (you can optimize with conditions like status: 'active' if needed)
    const branches = await Branch.find().populate('hospital_id', 'name');

    // Calculate distance manually using Haversine formula
    const nearby = branches
      .map(branch => {
        if (!branch.latitude || !branch.longitude || !branch.hospital_id) return null;

        const R = 6371; // Earth's radius in km
        const dLat = (branch.latitude - lat) * (Math.PI / 180);
        const dLon = (branch.longitude - lon) * (Math.PI / 180);

        const a =
          Math.sin(dLat / 2) * Math.sin(dLat / 2) +
          Math.cos(lat * Math.PI / 180) *
            Math.cos(branch.latitude * Math.PI / 180) *
            Math.sin(dLon / 2) *
            Math.sin(dLon / 2);

        const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
        const distance = R * c;

        return {
          hospitalId: branch.hospital_id._id,
          hospitalName: branch.hospital_id.name,
          branchName: branch.name,
          distance: parseFloat(distance.toFixed(2))
        };
      })
      .filter(item => item && item.distance <= radiusInKm);

    // Remove duplicates — same hospital, multiple branches
    const uniqueHospitals = Array.from(
      new Map(
        nearby.map(h => [h.hospitalId.toString(), h])
      ).values()
    );

    res.status(200).json({
      success: true,
      radius: `${radiusInKm} km`,
      totalHospitals: uniqueHospitals.length,
      data: uniqueHospitals
    });
  } catch (error) {
    console.error('Error fetching nearby hospitals:', error);
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};



exports.nearbyAppointment = async (req, res) => {
    try {
        const appointments = await Appointment.find({
        }).populate('hospital', 'name').lean()
        for (let appointment of appointments) {
            // Convert time to a readable format (10:00 AM)
            appointment.fappointmentDateTime = moment(appointment.appointmentDateTime).format('h:mm a');
            // get date like 22 
            appointment.appointmentDate = moment(appointment.appointmentDateTime).format('DD')
            appointment.appointmentMonth = moment(appointment.appointmentDateTime).format('MMM')
            appointment.speciality='Cardiologist • City Clinic'

        }
        res.status(200).json({
            success: true,
            data: appointments
        })
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Server error',
            error: error.message
        })
    }
}