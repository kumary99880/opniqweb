const Hospital = require('../../models/Hospital');
const Appointment = require('../../models/Appointment');
const Patient = require('../../models/Patient');
const User = require('../../models/User');
const Branch = require('../../models/Branch');

// Get hospital dashboard statistics
exports.getStatistics = async (req, res) => {
  try {
    // Get hospital ID from authenticated user or request
    const hospitalId = req.user?.hospital || req.query.hospitalId;
    
    if (!hospitalId) {
      return res.status(400).json({
        success: false,
        message: 'Hospital ID is required'
      });
    }

    // Get current date for time-based queries
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    const startOfWeek = new Date(today);
    startOfWeek.setDate(today.getDate() - today.getDay());
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    // Today's Appointment Statistics
    const todayAppointments = await Appointment.countDocuments({
      hospital: hospitalId,
      appointmentDate: { $gte: today, $lt: tomorrow }
    });

    const todayCompleted = await Appointment.countDocuments({
      hospital: hospitalId,
      appointmentDate: { $gte: today, $lt: tomorrow },
      status: 'completed'
    });

    const todayUpcoming = await Appointment.countDocuments({
      hospital: hospitalId,
      appointmentDate: { $gte: now },
      status: 'scheduled'
    });

    const todayCancelled = await Appointment.countDocuments({
      hospital: hospitalId,
      appointmentDate: { $gte: today, $lt: tomorrow },
      status: 'cancelled'
    });

    // Patient Statistics
    const totalPatients = await Patient.countDocuments({ hospital: hospitalId });
    const newPatientsThisMonth = await Patient.countDocuments({
      hospital: hospitalId,
      createdAt: { $gte: startOfMonth }
    });

    const admittedPatients = await Patient.countDocuments({
      hospital: hospitalId,
      status: 'admitted'
    });

    const dischargedToday = await Patient.countDocuments({
      hospital: hospitalId,
      status: 'discharged',
      updatedAt: { $gte: today, $lt: tomorrow }
    });

    // Doctor Statistics (Users with role doctor in this hospital)
    const totalDoctors = await User.countDocuments({
      hospital: hospitalId,
      role: 'doctor'
    });

    const availableDoctors = await User.countDocuments({
      hospital: hospitalId,
      role: 'doctor',
      status: 'active',
      availability: 'available'
    });

    const onCallDoctors = await User.countDocuments({
      hospital: hospitalId,
      role: 'doctor',
      status: 'active',
      availability: 'on-call'
    });

    const onLeaveDoctors = await User.countDocuments({
      hospital: hospitalId,
      role: 'doctor',
      availability: 'on-leave'
    });

    // Department/Branch Statistics
    const totalBranches = await Branch.countDocuments({ hospital: hospitalId });
    const activeBranches = await Branch.countDocuments({
      hospital: hospitalId,
      status: 'active'
    });

    res.status(200).json({
      success: true,
      data: {
        appointments: {
          today: todayAppointments,
          completed: todayCompleted,
          upcoming: todayUpcoming,
          cancelled: todayCancelled
        },
        patients: {
          total: totalPatients,
          new: newPatientsThisMonth,
          admitted: admittedPatients,
          discharged: dischargedToday
        },
        doctors: {
          total: totalDoctors,
          available: availableDoctors,
          onCall: onCallDoctors,
          onLeave: onLeaveDoctors
        },
        departments: {
          total: totalBranches,
          active: activeBranches
        }
      }
    });

  } catch (error) {
    console.error('Dashboard statistics error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch dashboard statistics',
      error: error.message
    });
  }
};

// Get recent activities for hospital
exports.getRecentActivities = async (req, res) => {
  try {
    const hospitalId = req.user?.hospital || req.query.hospitalId;
    
    if (!hospitalId) {
      return res.status(400).json({
        success: false,
        message: 'Hospital ID is required'
      });
    }

    const limit = parseInt(req.query.limit) || 10;
    const activities = [];

    // Recent appointments
    const recentAppointments = await Appointment.find({
      hospital: hospitalId,
      createdAt: { $gte: new Date(Date.now() - 24 * 60 * 60 * 1000) } // Last 24 hours
    })
    .populate('patient', 'firstName lastName')
    .sort({ createdAt: -1 })
    .limit(5)
    .lean();

    recentAppointments.forEach(appointment => {
      activities.push({
        id: appointment._id,
        type: 'appointment',
        title: 'New Appointment Scheduled',
        description: `Appointment for ${appointment.patient?.firstName} ${appointment.patient?.lastName}`,
        timeAgo: getTimeAgo(appointment.createdAt),
        createdAt: appointment.createdAt
      });
    });

    // Recent patients
    const recentPatients = await Patient.find({
      hospital: hospitalId,
      createdAt: { $gte: new Date(Date.now() - 24 * 60 * 60 * 1000) }
    })
    .sort({ createdAt: -1 })
    .limit(5)
    .lean();

    recentPatients.forEach(patient => {
      activities.push({
        id: patient._id,
        type: 'patient',
        title: 'New Patient Registered',
        description: `${patient.firstName} ${patient.lastName} registered`,
        timeAgo: getTimeAgo(patient.createdAt),
        createdAt: patient.createdAt
      });
    });

    // Recent doctor updates
    const recentDoctorUpdates = await User.find({
      hospital: hospitalId,
      role: 'doctor',
      updatedAt: { $gte: new Date(Date.now() - 24 * 60 * 60 * 1000) }
    })
    .sort({ updatedAt: -1 })
    .limit(3)
    .lean();

    recentDoctorUpdates.forEach(doctor => {
      activities.push({
        id: doctor._id,
        type: 'doctor',
        title: 'Doctor Status Updated',
        description: `Dr. ${doctor.firstName} ${doctor.lastName} updated availability`,
        timeAgo: getTimeAgo(doctor.updatedAt),
        createdAt: doctor.updatedAt
      });
    });

    // Sort all activities by creation time and limit
    activities.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    const limitedActivities = activities.slice(0, limit);

    res.status(200).json({
      success: true,
      data: limitedActivities
    });

  } catch (error) {
    console.error('Recent activities error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch recent activities',
      error: error.message
    });
  }
};

// Get appointment trends for hospital
exports.getAppointmentTrends = async (req, res) => {
  try {
    const hospitalId = req.user?.hospital || req.query.hospitalId;
    
    if (!hospitalId) {
      return res.status(400).json({
        success: false,
        message: 'Hospital ID is required'
      });
    }

    const days = parseInt(req.query.days) || 7;
    const trends = [];

    for (let i = days - 1; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      const startOfDay = new Date(date.getFullYear(), date.getMonth(), date.getDate());
      const endOfDay = new Date(startOfDay);
      endOfDay.setDate(endOfDay.getDate() + 1);

      const count = await Appointment.countDocuments({
        hospital: hospitalId,
        appointmentDate: { $gte: startOfDay, $lt: endOfDay }
      });

      trends.push({
        date: startOfDay.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        count: count
      });
    }

    res.status(200).json({
      success: true,
      data: trends
    });

  } catch (error) {
    console.error('Appointment trends error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch appointment trends',
      error: error.message
    });
  }
};

// Get department statistics
exports.getDepartmentStatistics = async (req, res) => {
  try {
    const hospitalId = req.user?.hospital || req.query.hospitalId;
    
    if (!hospitalId) {
      return res.status(400).json({
        success: false,
        message: 'Hospital ID is required'
      });
    }

    // Get appointment counts by department/branch
    const departmentStats = await Appointment.aggregate([
      {
        $match: { hospital: hospitalId }
      },
      {
        $lookup: {
          from: 'branches',
          localField: 'branch',
          foreignField: '_id',
          as: 'branchInfo'
        }
      },
      {
        $unwind: '$branchInfo'
      },
      {
        $group: {
          _id: '$branchInfo.name',
          appointmentCount: { $sum: 1 },
          completedCount: {
            $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] }
          }
        }
      },
      {
        $sort: { appointmentCount: -1 }
      },
      {
        $limit: 10
      }
    ]);

    res.status(200).json({
      success: true,
      data: departmentStats.map(dept => ({
        name: dept._id,
        appointments: dept.appointmentCount,
        completed: dept.completedCount
      }))
    });

  } catch (error) {
    console.error('Department statistics error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch department statistics',
      error: error.message
    });
  }
};

// Helper function to calculate time ago
function getTimeAgo(date) {
  const now = new Date();
  const diffInMs = now - new Date(date);
  const diffInMinutes = Math.floor(diffInMs / (1000 * 60));
  const diffInHours = Math.floor(diffInMs / (1000 * 60 * 60));
  const diffInDays = Math.floor(diffInMs / (1000 * 60 * 60 * 24));

  if (diffInMinutes < 60) {
    return `${diffInMinutes} minutes ago`;
  } else if (diffInHours < 24) {
    return `${diffInHours} hours ago`;
  } else {
    return `${diffInDays} days ago`;
  }
}