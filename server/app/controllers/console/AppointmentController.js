const Appointment = require('../../models/Appointment');
const Hospital = require('../../models/Hospital');
const Patient = require('../../models/Patient');
const User = require('../../models/User');
const ExcelJS = require('exceljs');
const moment = require('moment')

// Get all appointments with pagination


exports.index = async (req, res) => {
  try {
    const hospitals = await Hospital.findOne({user_id:req.user._id})

    if(!hospitals){
      res.status(400).json({
        success:false,
        message:"hospital not found"
      })
    }

     // Filter options
    const query = {hospital:hospitals._id};

    // Pagination options
    const options = {
      page: parseInt(req.query.page, 10) || 1,
      limit: parseInt(req.query.limit, 10) || 10,
      sort: { appointmentDateTime: -1 }, 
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

   

    // Add status filter if provided - handle multiple statuses
    if (req.query.status) {
      const statuses = req.query.status.split(',');
      const validStatuses = ['scheduled', 'completed', 'cancelled', 'no-show'];
      const filteredStatuses = statuses.filter(status => validStatuses.includes(status));
      
      if (filteredStatuses.length > 0) {
        query.status = filteredStatuses.length === 1 ? filteredStatuses[0] : { $in: filteredStatuses };
      }
    }

    // Add date range filter if provided - using appointmentDateTime
    if (req.query.startDate && req.query.endDate) {
      const startDate = new Date(req.query.startDate);
      const endDate = new Date(req.query.endDate);
      endDate.setHours(23, 59, 59, 999); // Include entire end date

      if (!isNaN(startDate.getTime()) && !isNaN(endDate.getTime())) {
        query.appointmentDateTime = {
          $gte: startDate,
          $lte: endDate
        };
      }
    }

    // Add specific date filter (for the frontend API call)
    if (req.query.date) {
      const date = new Date(req.query.date);
      if (!isNaN(date.getTime())) {
        const startOfDay = new Date(date);
        startOfDay.setHours(0, 0, 0, 0);
        const endOfDay = new Date(date);
        endOfDay.setHours(23, 59, 59, 999);
        
        query.appointmentDateTime = { // Changed from appointmentDate to appointmentDateTime
          $gte: startOfDay,
          $lte: endOfDay
        };
      }
    }

    // Add hospital filter if provided
    if (req.query.hospital) {
      query.hospital = req.query.hospital;
    }

    // Add branch filter if provided
    if (req.query.branch) {
      query.branch = req.query.branch;
    }

    // Add doctor filter if provided
    if (req.query.doctor) {
      query.doctor = req.query.doctor;
    }

    // Add patient search if provided
    if (req.query.patientSearch) {
      const patients = await Patient.find({
        $or: [
          { name: { $regex: req.query.patientSearch, $options: 'i' } }, // Changed from firstName/lastName to name
          { phone: { $regex: req.query.patientSearch, $options: 'i' } }
        ]
      }).select('_id').lean();

      if (patients.length > 0) {
        query.patient_id = { $in: patients.map(p => p._id) }; // Changed from patient to patient_id
      } else {
        // No patients found matching the search, return empty result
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
    
    // Format dates for response
    const formattedDocs = result.docs.map(appointment => {
      const appointmentDate = new Date(appointment.appointmentDateTime);
      
      return {
        ...appointment,
        // Format appointmentDateTime for display
        formattedAppointmentDateTime: moment(appointmentDate).format('DD-MM-YYYY HH:mm A'),
        // Extract just the time part
        appointmentTime: moment(appointmentDate).format('HH:mm'),
        formattedAppointmentTime: moment(appointmentDate).format('hh:mm A'),
        // Keep original date for sorting/filtering
        originalAppointmentDateTime: appointment.appointmentDateTime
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
      .populate('branchInfo')
      .populate('doctorId')
      .populate('hospital', 'name address city state')
      .lean()

    if (!appointment) {
      return res.status(404).json({ success: false, message: 'Appointment not found' });
    }

    res.status(200).json({ success: true, data: appointment });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};

// Create new appointment
exports.store = async (req, res) => {
  try {


    var user = await User.findOne({
      phone: req.body.patient.phone
    })

    if (user) {
      console.log("user already exists")
    } else {
      const user = new User()
      user.name = req.body.patient.name
      user.phone = req.body.patient.phone
      user.username = req.body.patient.phone
      user.role = 'user'
      await user.save()
    }

    var patient_id = null
    if (req.body.patient_id && req.body.patient_id != null) {
      patient_id = req.body.patient_id
    } else {
      const patient = new Patient()
      patient.name = req.body.patient.name
      patient.phone = req.body.patient.phone
      patient.age = req.body.patient.age
      patient.gender = req.body.patient.gender
      patient.location = req.body.patient.location    
      patient.phone = req.body.patient.phone    

      await patient.save()
      patient_id = patient._id
    }


    const appointment = new Appointment()
    appointment.patient_id = patient_id
    appointment.hospital = req.body.hospital
    appointment.location = req.body.location
    appointment.appointmentDate = req.body.appointmentDate
    appointment.time = req.body.time
    appointment.reason = req.body.reason
    appointment.notes = req.body.notes || ''
    appointment.status = req.body.status || 'scheduled'
    appointment.createdBy = req.user._id
    appointment.user_id = req.user._id

    const savedAppointment = await appointment.save();

 

    res.status(201).json({
      success: true,
      message: 'Appointment created successfully'
    });
  } catch (error) {
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map(val => val.message);
      return res.status(400).json({ success: false, message: messages });
    }

    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};

// Update appointment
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

// Delete appointment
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



// GET /api/appointments/export
exports.downloadAppointmentExcel = async (req, res) => {
  try {
    const appointments = await Appointment.find()
      .populate('user_id', 'name phone')
      .populate('hospital', 'name')
      .populate('branch', 'name')
      .populate('doctor', 'name specialization consultationFee')
      .populate('patient', 'name phone age gender location');

    // Create a new workbook and worksheet
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Appointments');

    // Define columns
    worksheet.columns = [
      { header: 'Appointment ID', key: 'id', width: 30 },
      { header: 'Patient Name', key: 'patientName', width: 20 },
      { header: 'Patient Phone', key: 'patientPhone', width: 15 },
      { header: 'Hospital', key: 'hospital', width: 25 },
      { header: 'Branch', key: 'branch', width: 20 },
      { header: 'Doctor', key: 'doctor', width: 20 },
      { header: 'Specialization', key: 'specialization', width: 20 },
      { header: 'Appointment Date', key: 'date', width: 20 },
      { header: 'Appointment Time', key: 'time', width: 15 },
      { header: 'Reason', key: 'reason', width: 25 },
      { header: 'Notes', key: 'notes', width: 30 },
      { header: 'Status', key: 'status', width: 15 },
    ];

    // Add rows
    appointments.forEach((app) => {
      worksheet.addRow({
        id: app._id.toString(),
        patientName: app.patient?.name || '',
        patientPhone: app.patient?.phone || '',
        hospital: app.hospital?.name || '',
        branch: app.branch?.name || '',
        doctor: app.doctor?.name || '',
        specialization: app.doctor?.specialization || '',
        date: new Date(app.appointmentDateTime).toLocaleDateString('en-IN'),
        time: app.appointmentTime,
        reason: app.reason || '',
        notes: app.notes || '',
        status: app.status || '',
      });
    });

    // Style the header
    worksheet.getRow(1).eachCell((cell) => {
      cell.font = { bold: true, color: { argb: 'FFFFFFFF' } };
      cell.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FF00564F' }, // greenish header
      };
      cell.alignment = { horizontal: 'center', vertical: 'middle' };
    });

    // Set response headers for Excel file
    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    );
    res.setHeader(
      'Content-Disposition',
      'attachment; filename=appointments.xlsx'
    );

    // Write to the response
    await workbook.xlsx.write(res);
    res.end();
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Error generating Excel file', error });
  }
};