const Hospital = require('../../models/Hospital');
const Appointment = require('../../models/Appointment');
const Patient = require('../../models/Patient');
const Offer = require('../../models/Offer');
const User = require('../../models/User');

// Get hospital performance report
exports.getHospitalReport = async (req, res) => {
  try {
    const { startDate, endDate, hospitalId } = req.query;
    
    // Build date filter
    const dateFilter = {};
    if (startDate && endDate) {
      dateFilter.createdAt = {
        $gte: new Date(startDate),
        $lte: new Date(endDate)
      };
    }

    // Build hospital filter
    const hospitalFilter = hospitalId ? { _id: hospitalId } : {};

    // Get hospital statistics
    const hospitals = await Hospital.aggregate([
      { $match: hospitalFilter },
      {
        $lookup: {
          from: 'appointments',
          localField: '_id',
          foreignField: 'hospital',
          as: 'appointments'
        }
      },
      {
        $lookup: {
          from: 'patients',
          localField: '_id',
          foreignField: 'preferredHospital',
          as: 'patients'
        }
      },
      {
        $project: {
          name: 1,
          city: 1,
          state: 1,
          status: 1,
          specialties: 1,
          totalAppointments: { $size: '$appointments' },
          completedAppointments: {
            $size: {
              $filter: {
                input: '$appointments',
                cond: { $eq: ['$$this.status', 'completed'] }
              }
            }
          },
          cancelledAppointments: {
            $size: {
              $filter: {
                input: '$appointments',
                cond: { $eq: ['$$this.status', 'cancelled'] }
              }
            }
          },
          totalPatients: { $size: '$patients' },
          createdAt: 1
        }
      },
      {
        $addFields: {
          completionRate: {
            $cond: {
              if: { $gt: ['$totalAppointments', 0] },
              then: {
                $multiply: [
                  { $divide: ['$completedAppointments', '$totalAppointments'] },
                  100
                ]
              },
              else: 0
            }
          },
          cancellationRate: {
            $cond: {
              if: { $gt: ['$totalAppointments', 0] },
              then: {
                $multiply: [
                  { $divide: ['$cancelledAppointments', '$totalAppointments'] },
                  100
                ]
              },
              else: 0
            }
          }
        }
      },
      { $sort: { totalAppointments: -1 } }
    ]);

    res.json({
      success: true,
      data: hospitals,
      summary: {
        totalHospitals: hospitals.length,
        totalAppointments: hospitals.reduce((sum, h) => sum + h.totalAppointments, 0),
        totalPatients: hospitals.reduce((sum, h) => sum + h.totalPatients, 0),
        averageCompletionRate: hospitals.length > 0 
          ? hospitals.reduce((sum, h) => sum + h.completionRate, 0) / hospitals.length 
          : 0
      }
    });
  } catch (error) {
    console.error('Hospital report error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to generate hospital report',
      error: error.message
    });
  }
};

// Get appointment analytics report
exports.getAppointmentReport = async (req, res) => {
  try {
    const { startDate, endDate, status, hospitalId } = req.query;
    
    // Build filters
    const filters = {};
    if (startDate && endDate) {
      filters.appointmentDate = {
        $gte: new Date(startDate),
        $lte: new Date(endDate)
      };
    }
    if (status) filters.status = status;
    if (hospitalId) filters.hospital = hospitalId;

    // Get appointment statistics by status
    const appointmentsByStatus = await Appointment.aggregate([
      { $match: filters },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 },
          appointments: { $push: '$$ROOT' }
        }
      }
    ]);

    // Get appointments by date (last 30 days)
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    
    const appointmentsByDate = await Appointment.aggregate([
      {
        $match: {
          appointmentDate: { $gte: thirtyDaysAgo },
          ...filters
        }
      },
      {
        $group: {
          _id: {
            $dateToString: { format: '%Y-%m-%d', date: '$appointmentDate' }
          },
          count: { $sum: 1 }
        }
      },
      { $sort: { '_id': 1 } }
    ]);

    // Get appointments by hospital
    const appointmentsByHospital = await Appointment.aggregate([
      { $match: filters },
      {
        $lookup: {
          from: 'hospitals',
          localField: 'hospital',
          foreignField: '_id',
          as: 'hospitalInfo'
        }
      },
      {
        $group: {
          _id: '$hospital',
          hospitalName: { $first: { $arrayElemAt: ['$hospitalInfo.name', 0] } },
          count: { $sum: 1 },
          completed: {
            $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] }
          },
          cancelled: {
            $sum: { $cond: [{ $eq: ['$status', 'cancelled'] }, 1, 0] }
          }
        }
      },
      { $sort: { count: -1 } }
    ]);

    // Get peak hours analysis
    const appointmentsByHour = await Appointment.aggregate([
      { $match: filters },
      {
        $group: {
          _id: { $hour: '$appointmentDate' },
          count: { $sum: 1 }
        }
      },
      { $sort: { '_id': 1 } }
    ]);

    res.json({
      success: true,
      data: {
        byStatus: appointmentsByStatus,
        byDate: appointmentsByDate,
        byHospital: appointmentsByHospital,
        byHour: appointmentsByHour
      },
      summary: {
        totalAppointments: appointmentsByStatus.reduce((sum, item) => sum + item.count, 0),
        completedRate: appointmentsByStatus.find(item => item._id === 'completed')?.count || 0,
        cancelledRate: appointmentsByStatus.find(item => item._id === 'cancelled')?.count || 0
      }
    });
  } catch (error) {
    console.error('Appointment report error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to generate appointment report',
      error: error.message
    });
  }
};

// Get patient demographics report
exports.getPatientReport = async (req, res) => {
  try {
    const { startDate, endDate, ageGroup, gender } = req.query;
    
    // Build filters
    const filters = {};
    if (startDate && endDate) {
      filters.createdAt = {
        $gte: new Date(startDate),
        $lte: new Date(endDate)
      };
    }
    if (gender) filters.gender = gender;

    // Get patients by age group
    const patientsByAge = await Patient.aggregate([
      { $match: filters },
      {
        $addFields: {
          age: {
            $floor: {
              $divide: [
                { $subtract: [new Date(), '$dateOfBirth'] },
                365.25 * 24 * 60 * 60 * 1000
              ]
            }
          }
        }
      },
      {
        $addFields: {
          ageGroup: {
            $switch: {
              branches: [
                { case: { $lt: ['$age', 18] }, then: 'Under 18' },
                { case: { $lt: ['$age', 30] }, then: '18-29' },
                { case: { $lt: ['$age', 45] }, then: '30-44' },
                { case: { $lt: ['$age', 60] }, then: '45-59' },
                { case: { $gte: ['$age', 60] }, then: '60+' }
              ],
              default: 'Unknown'
            }
          }
        }
      },
      {
        $group: {
          _id: '$ageGroup',
          count: { $sum: 1 },
          averageAge: { $avg: '$age' }
        }
      },
      { $sort: { '_id': 1 } }
    ]);

    // Get patients by gender
    const patientsByGender = await Patient.aggregate([
      { $match: filters },
      {
        $group: {
          _id: '$gender',
          count: { $sum: 1 }
        }
      }
    ]);

    // Get patient registration trends
    const registrationTrends = await Patient.aggregate([
      { $match: filters },
      {
        $group: {
          _id: {
            $dateToString: { format: '%Y-%m', date: '$createdAt' }
          },
          count: { $sum: 1 }
        }
      },
      { $sort: { '_id': 1 } }
    ]);

    // Get patients by preferred hospital
    const patientsByHospital = await Patient.aggregate([
      { $match: filters },
      {
        $lookup: {
          from: 'hospitals',
          localField: 'preferredHospital',
          foreignField: '_id',
          as: 'hospitalInfo'
        }
      },
      {
        $group: {
          _id: '$preferredHospital',
          hospitalName: { $first: { $arrayElemAt: ['$hospitalInfo.name', 0] } },
          count: { $sum: 1 }
        }
      },
      { $sort: { count: -1 } }
    ]);

    res.json({
      success: true,
      data: {
        byAge: patientsByAge,
        byGender: patientsByGender,
        registrationTrends: registrationTrends,
        byHospital: patientsByHospital
      },
      summary: {
        totalPatients: patientsByAge.reduce((sum, item) => sum + item.count, 0),
        averageAge: patientsByAge.reduce((sum, item) => sum + (item.averageAge * item.count), 0) / 
                   patientsByAge.reduce((sum, item) => sum + item.count, 0)
      }
    });
  } catch (error) {
    console.error('Patient report error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to generate patient report',
      error: error.message
    });
  }
};

// Get financial/revenue report
exports.getFinancialReport = async (req, res) => {
  try {
    const { startDate, endDate, hospitalId } = req.query;
    
    // Build filters
    const filters = { status: 'completed' }; // Only completed appointments for revenue
    if (startDate && endDate) {
      filters.appointmentDate = {
        $gte: new Date(startDate),
        $lte: new Date(endDate)
      };
    }
    if (hospitalId) filters.hospital = hospitalId;

    // Get revenue by hospital
    const revenueByHospital = await Appointment.aggregate([
      { $match: filters },
      {
        $lookup: {
          from: 'hospitals',
          localField: 'hospital',
          foreignField: '_id',
          as: 'hospitalInfo'
        }
      },
      {
        $group: {
          _id: '$hospital',
          hospitalName: { $first: { $arrayElemAt: ['$hospitalInfo.name', 0] } },
          totalRevenue: { $sum: { $ifNull: ['$fee', 0] } },
          appointmentCount: { $sum: 1 },
          averageFee: { $avg: { $ifNull: ['$fee', 0] } }
        }
      },
      { $sort: { totalRevenue: -1 } }
    ]);

    // Get revenue trends by month
    const revenueTrends = await Appointment.aggregate([
      { $match: filters },
      {
        $group: {
          _id: {
            $dateToString: { format: '%Y-%m', date: '$appointmentDate' }
          },
          revenue: { $sum: { $ifNull: ['$fee', 0] } },
          appointments: { $sum: 1 }
        }
      },
      { $sort: { '_id': 1 } }
    ]);

    // Get offer utilization
    const offerStats = await Offer.aggregate([
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 },
          totalDiscount: { $sum: { $ifNull: ['$discountAmount', 0] } }
        }
      }
    ]);

    res.json({
      success: true,
      data: {
        revenueByHospital: revenueByHospital,
        revenueTrends: revenueTrends,
        offerStats: offerStats
      },
      summary: {
        totalRevenue: revenueByHospital.reduce((sum, item) => sum + item.totalRevenue, 0),
        totalAppointments: revenueByHospital.reduce((sum, item) => sum + item.appointmentCount, 0),
        averageRevenuePerAppointment: revenueByHospital.length > 0 
          ? revenueByHospital.reduce((sum, item) => sum + item.totalRevenue, 0) / 
            revenueByHospital.reduce((sum, item) => sum + item.appointmentCount, 0)
          : 0
      }
    });
  } catch (error) {
    console.error('Financial report error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to generate financial report',
      error: error.message
    });
  }
};

// Get comprehensive system report
exports.getSystemReport = async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    
    // Build date filter
    const dateFilter = {};
    if (startDate && endDate) {
      dateFilter.createdAt = {
        $gte: new Date(startDate),
        $lte: new Date(endDate)
      };
    }

    // Get overall system statistics
    const [
      totalHospitals,
      activeHospitals,
      totalPatients,
      totalAppointments,
      completedAppointments,
      totalOffers,
      activeOffers
    ] = await Promise.all([
      Hospital.countDocuments(dateFilter),
      Hospital.countDocuments({ ...dateFilter, status: 'active' }),
      Patient.countDocuments(dateFilter),
      Appointment.countDocuments(dateFilter),
      Appointment.countDocuments({ ...dateFilter, status: 'completed' }),
      Offer.countDocuments(dateFilter),
      Offer.countDocuments({ ...dateFilter, status: 'active' })
    ]);

    // Get growth metrics (compare with previous period)
    const periodLength = startDate && endDate 
      ? new Date(endDate) - new Date(startDate)
      : 30 * 24 * 60 * 60 * 1000; // Default 30 days

    const previousPeriodStart = new Date(new Date(startDate || new Date()) - periodLength);
    const previousPeriodEnd = new Date(startDate || new Date());

    const previousPeriodFilter = {
      createdAt: {
        $gte: previousPeriodStart,
        $lte: previousPeriodEnd
      }
    };

    const [
      prevHospitals,
      prevPatients,
      prevAppointments
    ] = await Promise.all([
      Hospital.countDocuments(previousPeriodFilter),
      Patient.countDocuments(previousPeriodFilter),
      Appointment.countDocuments(previousPeriodFilter)
    ]);

    res.json({
      success: true,
      data: {
        overview: {
          hospitals: {
            total: totalHospitals,
            active: activeHospitals,
            growth: prevHospitals > 0 ? ((totalHospitals - prevHospitals) / prevHospitals * 100) : 0
          },
          patients: {
            total: totalPatients,
            growth: prevPatients > 0 ? ((totalPatients - prevPatients) / prevPatients * 100) : 0
          },
          appointments: {
            total: totalAppointments,
            completed: completedAppointments,
            completionRate: totalAppointments > 0 ? (completedAppointments / totalAppointments * 100) : 0,
            growth: prevAppointments > 0 ? ((totalAppointments - prevAppointments) / prevAppointments * 100) : 0
          },
          offers: {
            total: totalOffers,
            active: activeOffers,
            utilizationRate: totalOffers > 0 ? (activeOffers / totalOffers * 100) : 0
          }
        }
      }
    });
  } catch (error) {
    console.error('System report error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to generate system report',
      error: error.message
    });
  }
};



