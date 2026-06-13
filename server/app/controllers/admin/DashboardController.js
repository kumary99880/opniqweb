const Hospital = require('../../models/Hospital');
const Appointment = require('../../models/Appointment');
const Patient = require('../../models/Patient');
const Offer = require('../../models/Offer');
const User = require('../../models/User');

// Get dashboard statistics
exports.getStatistics = async (req, res) => {
  try {
    // Get current date for time-based queries
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const startOfLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const endOfLastMonth = new Date(now.getFullYear(), now.getMonth(), 0);

    // Hospital Statistics
    const totalHospitals = await Hospital.countDocuments();
    const activeHospitals = await Hospital.countDocuments({ status: 'active' });
    const hospitalsThisMonth = await Hospital.countDocuments({ 
      createdAt: { $gte: startOfMonth } 
    });
    const hospitalsLastMonth = await Hospital.countDocuments({ 
      createdAt: { $gte: startOfLastMonth, $lte: endOfLastMonth } 
    });

    // Appointment Statistics
    const totalAppointments = await Appointment.countDocuments();
    const completedAppointments = await Appointment.countDocuments({ status: 'completed' });
    const upcomingAppointments = await Appointment.countDocuments({ 
      status: 'scheduled',
      appointmentDate: { $gte: now }
    });
    const appointmentsThisMonth = await Appointment.countDocuments({ 
      createdAt: { $gte: startOfMonth } 
    });
    const appointmentsLastMonth = await Appointment.countDocuments({ 
      createdAt: { $gte: startOfLastMonth, $lte: endOfLastMonth } 
    });

    // Patient Statistics
    const totalPatients = await Patient.countDocuments();
    const activePatientsCount = await Patient.countDocuments({ status: 'active' });
    const newPatientsThisMonth = await Patient.countDocuments({ 
      createdAt: { $gte: startOfMonth } 
    });
    const patientsLastMonth = await Patient.countDocuments({ 
      createdAt: { $gte: startOfLastMonth, $lte: endOfLastMonth } 
    });

    // Offer Statistics
    const totalOffers = await Offer.countDocuments();
    const activeOffers = await Offer.countDocuments({ 
      status: 'active',
      valid_till: { $gte: now }
    });
    const expiredOffers = await Offer.countDocuments({ 
      $or: [
        { valid_till: { $lt: now } },
        { status: 'inactive' }
      ]
    });

    // Doctor Statistics (Users with role doctor)
    const totalDoctors = await User.countDocuments({ role: 'doctor' });
    const activeDoctors = await User.countDocuments({ 
      role: 'doctor', 
      status: 'active' 
    });

    // Calculate growth percentages
    const hospitalGrowth = hospitalsLastMonth > 0 
      ? ((hospitalsThisMonth - hospitalsLastMonth) / hospitalsLastMonth * 100).toFixed(1)
      : 0;

    const appointmentGrowth = appointmentsLastMonth > 0 
      ? ((appointmentsThisMonth - appointmentsLastMonth) / appointmentsLastMonth * 100).toFixed(1)
      : 0;

    const patientGrowth = patientsLastMonth > 0 
      ? ((newPatientsThisMonth - patientsLastMonth) / patientsLastMonth * 100).toFixed(1)
      : 0;

    res.status(200).json({
      success: true,
      data: {
        hospitals: {
          total: totalHospitals,
          active: activeHospitals,
          inactive: totalHospitals - activeHospitals,
          growth: parseFloat(hospitalGrowth)
        },
        appointments: {
          total: totalAppointments,
          completed: completedAppointments,
          upcoming: upcomingAppointments,
          growth: parseFloat(appointmentGrowth)
        },
        patients: {
          total: totalPatients,
          active: activePatientsCount,
          new: newPatientsThisMonth,
          growth: parseFloat(patientGrowth)
        },
        doctors: {
          total: totalDoctors,
          available: activeDoctors,
          avgRating: '4.7', // This would need to be calculated from actual ratings
          growth: 5.2 // Placeholder - would need historical data
        },
        offers: {
          total: totalOffers,
          active: activeOffers,
          expired: expiredOffers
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

// Get recent activities
exports.getRecentActivities = async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 10;

    // Get recent hospitals
    const recentHospitals = await Hospital.find()
      .sort({ createdAt: -1 })
      .limit(3)
      .select('name createdAt')
      .lean();

    // Get recent appointments
    const recentAppointments = await Appointment.find()
      .populate('patient', 'name')
      .populate('hospital', 'name')
      .sort({ createdAt: -1 })
      .limit(3)
      .select('patient hospital status createdAt appointmentDate')
      .lean();

    // Get recent patients
    const recentPatients = await Patient.find()
      .sort({ createdAt: -1 })
      .limit(2)
      .select('name createdAt')
      .lean();

    // Get recent offers
    const recentOffers = await Offer.find()
      .populate('hospital', 'name')
      .sort({ createdAt: -1 })
      .limit(2)
      .select('title hospital status createdAt')
      .lean();

    // Combine and format activities
    const activities = [];

    // Add hospital activities
    recentHospitals.forEach(hospital => {
      activities.push({
        id: `hospital_${hospital._id}`,
        type: 'hospital',
        title: hospital.name,
        action: 'registered',
        user: 'System',
        time: hospital.createdAt
      });
    });

    // Add appointment activities
    recentAppointments.forEach(appointment => {
      activities.push({
        id: `appointment_${appointment._id}`,
        type: 'appointment',
        title: `Appointment at ${appointment.hospital?.name || 'Unknown Hospital'}`,
        action: appointment.status === 'completed' ? 'completed' : 'scheduled',
        user: appointment.patient?.name || 'Unknown Patient',
        time: appointment.createdAt
      });
    });

    // Add patient activities
    recentPatients.forEach(patient => {
      activities.push({
        id: `patient_${patient._id}`,
        type: 'patient',
        title: 'New Patient Registration',
        action: 'registered',
        user: patient.name,
        time: patient.createdAt
      });
    });

    // Add offer activities
    recentOffers.forEach(offer => {
      activities.push({
        id: `offer_${offer._id}`,
        type: 'offer',
        title: offer.title,
        action: offer.status === 'active' ? 'published' : 'created',
        user: offer.hospital?.name || 'Unknown Hospital',
        time: offer.createdAt
      });
    });

    // Sort by time and limit
    activities.sort((a, b) => new Date(b.time) - new Date(a.time));
    const limitedActivities = activities.slice(0, limit);

    // Format time for display
    const formatTimeAgo = (date) => {
      const now = new Date();
      const diffMs = now - new Date(date);
      const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
      const diffDays = Math.floor(diffHours / 24);

      if (diffDays > 0) {
        return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;
      } else if (diffHours > 0) {
        return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
      } else {
        return 'Just now';
      }
    };

    const formattedActivities = limitedActivities.map(activity => ({
      ...activity,
      time: formatTimeAgo(activity.time)
    }));

    res.status(200).json({
      success: true,
      data: formattedActivities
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

// Get chart data for appointments over time
exports.getAppointmentTrends = async (req, res) => {
  try {
    const days = parseInt(req.query.days) || 30;
    const endDate = new Date();
    const startDate = new Date();
    startDate.setDate(endDate.getDate() - days);

    const appointmentTrends = await Appointment.aggregate([
      {
        $match: {
          createdAt: { $gte: startDate, $lte: endDate }
        }
      },
      {
        $group: {
          _id: {
            year: { $year: '$createdAt' },
            month: { $month: '$createdAt' },
            day: { $dayOfMonth: '$createdAt' }
          },
          count: { $sum: 1 },
          completed: {
            $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] }
          },
          scheduled: {
            $sum: { $cond: [{ $eq: ['$status', 'scheduled'] }, 1, 0] }
          }
        }
      },
      {
        $sort: { '_id.year': 1, '_id.month': 1, '_id.day': 1 }
      }
    ]);

    res.status(200).json({
      success: true,
      data: appointmentTrends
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