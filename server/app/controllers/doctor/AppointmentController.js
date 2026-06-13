const Doctor = require("../../models/Doctor");
const Appointment = require("../../models/Appointment");
const moment = require('moment')

const Patient = require("../../models/Patient");


exports.index = async (req, res) => {
  try {
    const doctors = await Doctor.findOne({ user_id: req.user._id });

    if (!doctors) {
      return res.status(400).json({
        success: false,
        message: "Doctor not found"
      });
    }

    // Base query
    const query = { doctor: doctors._id };

    // Pagination options
    const options = {
      page: parseInt(req.query.page, 10) || 1,
      limit: parseInt(req.query.limit, 10) || 10,
      sort: { appointmentDateTime: -1 },
      populate: [
        { path: 'patient', select: 'name phone age gender location' },
        { path: 'hospital', select: 'name' },
        { path: 'branch', select: 'name' },
        { path: 'doctor' },
        { path: 'user_id', select: 'name phone' }
      ],
      lean: true
    };

    // -------------------------------
    // 🗂️ Filters
    // -------------------------------

    // Status filter
    if (req.query.status) {
      const statuses = req.query.status.split(',');
      const validStatuses = ['scheduled', 'completed', 'cancelled', 'no-show'];
      const filteredStatuses = statuses.filter(s => validStatuses.includes(s));
      if (filteredStatuses.length > 0) {
        query.status = filteredStatuses.length === 1 ? filteredStatuses[0] : { $in: filteredStatuses };
      }
    }

    // Date range filter
    if (req.query.startDate && req.query.endDate) {
      const startDate = new Date(req.query.startDate);
      const endDate = new Date(req.query.endDate);
      endDate.setHours(23, 59, 59, 999);
      if (!isNaN(startDate) && !isNaN(endDate)) {
        query.appointmentDateTime = { $gte: startDate, $lte: endDate };
      }
    }

    // Specific date filter
    if (req.query.date) {
      const date = new Date(req.query.date);
      if (!isNaN(date)) {
        const startOfDay = new Date(date);
        startOfDay.setHours(0, 0, 0, 0);
        const endOfDay = new Date(date);
        endOfDay.setHours(23, 59, 59, 999);
        query.appointmentDateTime = { $gte: startOfDay, $lte: endOfDay };
      }
    }

    // Hospital filter
    if (req.query.hospital) query.hospital = req.query.hospital;
    if (req.query.branch) query.branch = req.query.branch;
    if (req.query.doctor) query.doctor = req.query.doctor;

    // Patient search filter
    if (req.query.patientSearch) {
      const patients = await Patient.find({
        $or: [
          { name: { $regex: req.query.patientSearch, $options: 'i' } },
          { phone: { $regex: req.query.patientSearch, $options: 'i' } }
        ]
      }).select('_id').lean();

      if (patients.length > 0) {
        query.patient_id = { $in: patients.map(p => p._id) };
      } else {
        // No patient found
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

    // -------------------------------
    // 📋 Fetch and format data
    // -------------------------------
    const result = await Appointment.paginate(query, options);

    const formattedDocs = result.docs.map(appointment => {
      const start = moment(appointment.appointmentDateTime);
      const end = moment(appointment.appointmentDateTime).add(1, 'hour'); 

      return {
        ...appointment,
        formattedAppointmentDateTime: start.format('DD-MM-YYYY HH:mm A'),
        appointmentTime: `${start.format('HH:mm')} - ${end.format('HH:mm')}`,
        formattedAppointmentTime: `${start.format('hh:mm A')} - ${end.format('hh:mm A')}`,
      };
    });

    // -------------------------------
    // ✅ Response
    // -------------------------------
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


// exports.show = async (req, res) => {
//   try {
//     const appointment = await Appointment.findById(req.params.id)
//       .populate('patient')
//       .populate('branchInfo')
//       .populate('doctorId')
//       .populate('hospital', 'name address city state')
//       .lean()

//     if (!appointment) {
//       return res.status(404).json({ success: false, message: 'Appointment not found' });
//     }

//     res.status(200).json({ success: true, data: appointment });
//   } catch (error) {
//     res.status(500).json({ success: false, message: 'Server error', error: error.message });
//   }
// };


exports.show = async (req, res) => {
  try {
    const appointment = await Appointment.findById(req.params.id)

     .populate('patient')
      .populate('branchInfo')
      .populate('doctorId')
      .populate('hospital', 'name address city state')

      
  
      .populate('user_id', 'name phone')
      .lean();

    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: 'Appointment not found',
      });
    }

    // ✅ Format date/time like in index
    const start = moment(appointment.appointmentDateTime);
    const end = moment(appointment.appointmentDateTime).add(1, 'hour'); // 1-hour slot

    appointment.formattedAppointmentDateTime = start.format('DD-MM-YYYY HH:mm A');

    appointment.formattedAppointmentTime = `${start.format('hh:mm A')} - ${end.format('hh:mm A')}`;

    res.status(200).json({
      success: true,
      data: appointment,
    });
  } catch (error) {
    console.error('Appointment show error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message,
    });
  }
};

exports.update = async (req, res) => {
  try {
    const appointment = await Appointment.findById(req.params.id);

    if (!appointment) {
      return res.status(404).json({ success: false, message: 'Appointment not found' });
    }

    // Update fields
    const updatedAppointment = await Appointment.findByIdAndUpdate(
      req.params.id,
      { ...req.body, updatedAt: Date.now() },
      { new: true, runValidators: true }
    )
      .populate('patient', 'firstName lastName email')
      .populate('hospital', 'name')
      .populate('doctor', 'firstName lastName');

    res.status(200).json({
      success: true,
      data: updatedAppointment,
      message: 'Appointment updated successfully'
    });
  } catch (error) {
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map(val => val.message);
      return res.status(400).json({ success: false, message: messages });
    }

    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};


exports.updateStatus = async (req, res) => {
  try {
    const { status } = req.body;

    if (!status || !['scheduled', 'completed', 'cancelled', 'no-show'].includes(status)) {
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