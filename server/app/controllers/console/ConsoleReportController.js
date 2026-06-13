const Hospital = require('../../models/Hospital');
const Appointment = require('../../models/Appointment');
const Patient = require('../../models/Patient');
const Branch = require('../../models/Branch');
const mongoose = require('mongoose');
const path = require('path');
const fs = require('fs');

// Get overview report for hospital
exports.getOverviewReport = async (req, res) => {
  try {
    const hospitalId = req.hospital._id
    const { startDate, endDate } = req.query;

    if (!hospitalId) {
      return res.status(400).json({
        success: false,
        message: 'Hospital ID is required'
      });
    }

    // Build date filter
    const dateFilter = {};
    if (startDate && endDate) {
      dateFilter.appointmentDate = {
        $gte: new Date(startDate),
        $lte: new Date(endDate)
      };
    }

    // Get current period stats
    const currentStats = await Promise.all([
      Appointment.countDocuments({ hospital: hospitalId, ...dateFilter }),
      Appointment.countDocuments({ hospital: hospitalId, ...dateFilter, status: 'completed' }),
      Patient.countDocuments({ preferredHospital: hospitalId }),
      Appointment.aggregate([
        { $match: { hospital: hospitalId, ...dateFilter, status: 'completed' } },
        { $group: { _id: null, totalRevenue: { $sum: { $ifNull: ['$fee', 0] } } } }
      ])
    ]);

    // Get previous period for comparison
    const periodDays = startDate && endDate ?
      Math.ceil((new Date(endDate) - new Date(startDate)) / (1000 * 60 * 60 * 24)) : 30;

    const prevStartDate = new Date();
    prevStartDate.setDate(prevStartDate.getDate() - (periodDays * 2));
    const prevEndDate = new Date();
    prevEndDate.setDate(prevEndDate.getDate() - periodDays);

    const prevStats = await Promise.all([
      Appointment.countDocuments({
        hospital: hospitalId,
        appointmentDate: { $gte: prevStartDate, $lte: prevEndDate }
      }),
      Patient.countDocuments({
        preferredHospital: hospitalId,
        createdAt: { $gte: prevStartDate, $lte: prevEndDate }
      })
    ]);

    // Calculate growth rates
    const appointmentGrowth = prevStats[0] > 0 ?
      ((currentStats[0] - prevStats[0]) / prevStats[0] * 100) : 0;
    const patientGrowth = prevStats[1] > 0 ?
      ((currentStats[2] - prevStats[1]) / prevStats[1] * 100) : 0;

    // Get appointment trends (last 7 days)
    const appointmentTrends = [];
    for (let i = 6; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      const startOfDay = new Date(date.setHours(0, 0, 0, 0));
      const endOfDay = new Date(date.setHours(23, 59, 59, 999));

      const count = await Appointment.countDocuments({
        hospital: hospitalId,
        appointmentDate: { $gte: startOfDay, $lte: endOfDay }
      });

      appointmentTrends.push({
        date: startOfDay.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        count: count
      });
    }

    // Get department stats
    const departmentStats = await Appointment.aggregate([
      { $match: { hospital: hospitalId, ...dateFilter } },
      {
        $lookup: {
          from: 'branches',
          localField: 'branch',
          foreignField: '_id',
          as: 'branchInfo'
        }
      },
      { $unwind: '$branchInfo' },
      {
        $group: {
          _id: '$branchInfo._id',
          name: { $first: '$branchInfo.name' },
          appointments: { $sum: 1 }
        }
      },
      { $sort: { appointments: -1 } },
      { $limit: 10 }
    ]);

    const totalRevenue = currentStats[3][0]?.totalRevenue || 0;
    const completionRate = currentStats[0] > 0 ? (currentStats[1] / currentStats[0] * 100) : 0;

    res.json({
      success: true,
      summary: {
        totalAppointments: currentStats[0],
        totalPatients: currentStats[2],
        completionRate: completionRate,
        totalRevenue: totalRevenue,
        appointmentGrowth: appointmentGrowth,
        patientGrowth: patientGrowth
      },
      data: {
        appointmentTrends: appointmentTrends,
        departmentStats: departmentStats
      }
    });
  } catch (error) {
    console.error('Overview report error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to generate overview report',
      error: error.message
    });
  }
};

// Get appointment analytics report for hospital
exports.getAppointmentReport = async (req, res) => {
  try {
    const hospitalId = req.hospital._id
    const { startDate, endDate, status } = req.query;

    if (!hospitalId) {
      return res.status(400).json({
        success: false,
        message: 'Hospital ID is required'
      });
    }

    // Build filters
    const filters = { hospital: hospitalId };
    if (startDate && endDate) {
      filters.appointmentDate = {
        $gte: new Date(startDate),
        $lte: new Date(endDate)
      };
    }
    if (status) filters.status = status;

    // Get appointment statistics by status
    const appointmentsByStatus = await Appointment.aggregate([
      { $match: filters },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 }
        }
      }
    ]);

    // Get appointments by date (last 30 days)
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const appointmentsByDate = await Appointment.aggregate([
      {
        $match: {
          hospital: hospitalId,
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

    // Get recent appointments with patient and department info
    const recentAppointments = await Appointment.aggregate([
      { $match: filters },
      {
        $lookup: {
          from: 'patients',
          localField: 'patient',
          foreignField: '_id',
          as: 'patientInfo'
        }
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
        $project: {
          appointmentDate: 1,
          appointmentTime: 1,
          status: 1,
          fee: 1,
          patientName: { $arrayElemAt: ['$patientInfo.name', 0] },
          patientPhone: { $arrayElemAt: ['$patientInfo.phone', 0] },
          departmentName: { $arrayElemAt: ['$branchInfo.name', 0] }
        }
      },
      { $sort: { appointmentDate: -1 } },
      { $limit: 50 }
    ]);

    res.json({
      success: true,
      data: {
        byStatus: appointmentsByStatus,
        byDate: appointmentsByDate,
        byHour: appointmentsByHour,
        recentAppointments: recentAppointments
      },
      summary: {
        totalAppointments: appointmentsByStatus.reduce((sum, item) => sum + item.count, 0),
        completedCount: appointmentsByStatus.find(item => item._id === 'completed')?.count || 0,
        cancelledCount: appointmentsByStatus.find(item => item._id === 'cancelled')?.count || 0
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

// Get patient demographics report for hospital
exports.getPatientReport = async (req, res) => {
  try {
    const hospitalId = req.hospital._id
    const { startDate, endDate, ageGroup, gender } = req.query;

    if (!hospitalId) {
      return res.status(400).json({
        success: false,
        message: 'Hospital ID is required'
      });
    }

    // Build filters
    const filters = { preferredHospital: hospitalId };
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

    res.json({
      success: true,
      data: {
        byAge: patientsByAge,
        byGender: patientsByGender,
        registrationTrends: registrationTrends
      },
      summary: {
        totalPatients: patientsByAge.reduce((sum, item) => sum + item.count, 0),
        averageAge: patientsByAge.reduce((sum, item) => sum + (item.averageAge * item.count), 0) /
          patientsByAge.reduce((sum, item) => sum + item.count, 0) || 0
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

// Get department performance report for hospital
exports.getDepartmentReport = async (req, res) => {
  try {
    const hospitalId = req.hospital._id
    const { startDate, endDate } = req.query;

    if (!hospitalId) {
      return res.status(400).json({
        success: false,
        message: 'Hospital ID is required'
      });
    }

    // Build date filter
    const dateFilter = {};
    if (startDate && endDate) {
      dateFilter.appointmentDate = {
        $gte: new Date(startDate),
        $lte: new Date(endDate)
      };
    }

    // Get department statistics
    const departmentStats = await Appointment.aggregate([
      { $match: { hospital: hospitalId, ...dateFilter } },
      {
        $lookup: {
          from: 'branches',
          localField: 'branch',
          foreignField: '_id',
          as: 'branchInfo'
        }
      },
      { $unwind: '$branchInfo' },
      {
        $group: {
          _id: '$branchInfo._id',
          name: { $first: '$branchInfo.name' },
          appointments: { $sum: 1 },
          completed: {
            $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] }
          },
          cancelled: {
            $sum: { $cond: [{ $eq: ['$status', 'cancelled'] }, 1, 0] }
          },
          revenue: {
            $sum: {
              $cond: [
                { $eq: ['$status', 'completed'] },
                { $ifNull: ['$fee', 0] },
                0
              ]
            }
          }
        }
      },
      {
        $addFields: {
          completionRate: {
            $cond: {
              if: { $gt: ['$appointments', 0] },
              then: { $multiply: [{ $divide: ['$completed', '$appointments'] }, 100] },
              else: 0
            }
          }
        }
      },
      { $sort: { appointments: -1 } }
    ]);

    res.json({
      success: true,
      data: {
        departmentStats: departmentStats
      },
      summary: {
        totalDepartments: departmentStats.length,
        totalAppointments: departmentStats.reduce((sum, dept) => sum + dept.appointments, 0),
        totalRevenue: departmentStats.reduce((sum, dept) => sum + dept.revenue, 0),
        averageCompletionRate: departmentStats.length > 0
          ? departmentStats.reduce((sum, dept) => sum + dept.completionRate, 0) / departmentStats.length
          : 0
      }
    });
  } catch (error) {
    console.error('Department report error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to generate department report',
      error: error.message
    });
  }
};

// Get financial report for hospital
exports.getFinancialReport = async (req, res) => {
  try {
    const hospitalId = req.hospital._id
    const { startDate, endDate } = req.query;

    if (!hospitalId) {
      return res.status(400).json({
        success: false,
        message: 'Hospital ID is required'
      });
    }

    // Build filters
    const filters = {
      hospital: hospitalId,
      status: 'completed' // Only completed appointments for revenue
    };
    if (startDate && endDate) {
      filters.appointmentDate = {
        $gte: new Date(startDate),
        $lte: new Date(endDate)
      };
    }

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

    // Get revenue by department
    const revenueByDepartment = await Appointment.aggregate([
      { $match: filters },
      {
        $lookup: {
          from: 'branches',
          localField: 'branch',
          foreignField: '_id',
          as: 'branchInfo'
        }
      },
      { $unwind: '$branchInfo' },
      {
        $group: {
          _id: '$branchInfo._id',
          departmentName: { $first: '$branchInfo.name' },
          totalRevenue: { $sum: { $ifNull: ['$fee', 0] } },
          appointmentCount: { $sum: 1 },
          averageFee: { $avg: { $ifNull: ['$fee', 0] } }
        }
      },
      { $sort: { totalRevenue: -1 } }
    ]);

    // Calculate summary
    const totalRevenue = revenueByDepartment.reduce((sum, dept) => sum + dept.totalRevenue, 0);
    const totalAppointments = revenueByDepartment.reduce((sum, dept) => sum + dept.appointmentCount, 0);
    const averageRevenuePerAppointment = totalAppointments > 0 ? totalRevenue / totalAppointments : 0;

    res.json({
      success: true,
      data: {
        revenueTrends: revenueTrends,
        revenueByDepartment: revenueByDepartment
      },
      summary: {
        totalRevenue: totalRevenue,
        totalAppointments: totalAppointments,
        averageRevenuePerAppointment: averageRevenuePerAppointment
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



exports.downloadCpalFile = async (req, res) => {
  try {
    const filePath = path.join(process.cwd(), 'public', 'cpal.docx');
    console.log('Resolved file path:', filePath);

    // Check if file exists
    if (!fs.existsSync(filePath)) {
      return res.status(404).json({
        success: false,
        message: 'File not found'
      });
    }

    // Set headers for file download
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
    res.setHeader('Content-Disposition', 'attachment; filename="cpal.docx"');

    // Stream the file to response
    const fileStream = fs.createReadStream(filePath);
    fileStream.pipe(res);

  } catch (error) {
    console.error('Error downloading file:', error);
    res.status(500).json({
      success: false,
      message: 'Error downloading file'
    });
  }
};