const express = require('express');

const router = express.Router();


const AuthController = require('../app/controllers/admin/AuthController');
const DashboardController = require('../app/controllers/admin/DashboardController');
const ReportController = require('../app/controllers/admin/ReportController');
const HospitalController = require('../app/controllers/admin/HospitalController');
const BranchController = require('../app/controllers/admin/BranchController');
const SpecialtyController = require('../app/controllers/admin/SpecialtyController');
const AppointmentController = require('../app/controllers/admin/AppointmentController');
const UserController = require('../app/controllers/admin/UserController');
const SlideController = require('../app/controllers/admin/SlideController');
const OfferController = require('../app/controllers/admin/OfferController');
const DoctorController = require('../app/controllers/admin/DoctorController');
const PatientController = require('../app/controllers/admin/PatientController');
const MembershipController = require('../app/controllers/admin/MembershipController');



const adminAuth = require('../app/middlewares/adminAuth');
const multer = require('multer');
const auth = require('../app/middlewares/auth');
 const upload = multer({ storage: multer.memoryStorage() });

// auth
router.post('/login', AuthController.login)
router.get('/user-info',auth, AuthController.userInfo)
router.post('/register', AuthController.register)

// dashboard
router.get('/dashboard/statistics', adminAuth, DashboardController.getStatistics);
router.get('/dashboard/activities', adminAuth, DashboardController.getRecentActivities);
router.get('/dashboard/appointment-trends', adminAuth, DashboardController.getAppointmentTrends);

// reports
router.get('/reports/hospitals', adminAuth, ReportController.getHospitalReport);
router.get('/reports/appointments', adminAuth, ReportController.getAppointmentReport);
router.get('/reports/patients', adminAuth, ReportController.getPatientReport);
router.get('/reports/financial', adminAuth, ReportController.getFinancialReport);
router.get('/reports/system', adminAuth, ReportController.getSystemReport);



// hospitals
router.get('/doctors', DoctorController.index);
router.get('/doctors/:id', DoctorController.show);

router.get('/doctors/:id/appointmentDate', DoctorController.getAppointmentDateByDoctorSlot);
router.get('/leaves/doctors/:doctorId', DoctorController.doctorByShowLeave);
router.delete('/doctors/:id', adminAuth, DoctorController.delete);


// MembershipController
router.get('/membership', adminAuth, MembershipController.index);
router.get('/membership/:id', adminAuth, MembershipController.show);
router.put('/membership/:id', adminAuth, MembershipController.update);
router.delete('/membership/:id', adminAuth, MembershipController.delete);
router.post('/membership', adminAuth, MembershipController.store);


// Patients
router.get('/patients', adminAuth, PatientController.index);
router.post('/patients', adminAuth, PatientController.store);

// hospitals
router.get('/hospitals', adminAuth, HospitalController.index);
router.get('/hospitals/:id', adminAuth, HospitalController.show);
router.post('/hospitals', adminAuth, HospitalController.store);
router.put('/hospitals/:id', adminAuth, HospitalController.update);

router.delete('/hospitals/:id', adminAuth, HospitalController.destroy);
router.patch('/hospitals/:id/status', adminAuth, HospitalController.updateStatus);
router.get('/hospitals/:id/branches', adminAuth, HospitalController.branchShowByHospitalId);
router.get('/hospitals/:id/appointments', adminAuth, HospitalController.appointmentShowByHospitalId);
router.post('/hospitals/:id/reset-password', adminAuth, HospitalController.resetPassword);

// branches
router.get('/branches', BranchController.index);
router.get('/branches/:id', adminAuth, BranchController.show);
router.patch('/branches/:id/status', adminAuth, BranchController.status);
router.get('/branches/:id/patients', adminAuth, BranchController.patientShowByBranchId);
router.get('/branches/:branch_id/doctors', adminAuth, BranchController.doctorShowByBranchId);
router.post('/branches', adminAuth, BranchController.store);
router.put('/branches/:id', adminAuth, BranchController.update);
router.delete('/branches/:id', adminAuth, BranchController.destroy);

// specialties
router.get('/specialties', SpecialtyController.index);
router.get('/specialties/:id', adminAuth, SpecialtyController.show);
router.post('/specialties', adminAuth,  SpecialtyController.store);
router.put('/specialties/:id', adminAuth, SpecialtyController.update);
router.delete('/specialties/:id', adminAuth, SpecialtyController.destroy);
router.put('/specialties/:id/status', adminAuth, SpecialtyController.updateStatus);

// appointments
router.get('/appointments', adminAuth, AppointmentController.index);
router.get('/appointments/:id', adminAuth, AppointmentController.show);
router.post('/appointments', AppointmentController.store);
router.get('/appointments', adminAuth, AppointmentController.getAppointments);
router.put('/appointments/:id', adminAuth, AppointmentController.update);
router.delete('/appointments/:id', adminAuth, AppointmentController.destroy);
router.patch('/appointments/:id/status', adminAuth, AppointmentController.updateStatus);
router.get('/appointment-status-counts', adminAuth, AppointmentController.getStatusCounts);

// users
router.get('/users', adminAuth, UserController.index);
router.get('/users/:id', adminAuth, UserController.show);
router.get('/users/phone/:phone', UserController.getUserByPhone);

// slides
router.get('/slides', adminAuth, SlideController.index);    
router.post('/slides', adminAuth, upload.single('image'), SlideController.store);
router.put('/slides/:id', adminAuth, upload.single('image'), SlideController.update);
router.delete('/slides/:id', adminAuth, SlideController.destroy);
router.get('/slides/:id', adminAuth, SlideController.show);

// offers
router.get('/offers', adminAuth, OfferController.index);
router.get('/offers/:id', adminAuth, OfferController.show);
router.post('/offers', adminAuth, upload.single('image'), OfferController.store);
router.put('/offers/:id', adminAuth, upload.single('image'), OfferController.update);
router.delete('/offers/:id', adminAuth, OfferController.destroy);
router.patch('/offers/:id/status', adminAuth, OfferController.updateStatus);
router.get('/offer-statistics', adminAuth, OfferController.getStatistics);

// Test email endpoint
const { sendTestEmail } = require('../config/emailService');
router.post('/test-email', async (req, res) => {
  try {
    const { email, recipientName } = req.body;
    
    if (!email) {
      return res.status(400).json({
        success: false,
        message: 'Email address is required'
      });
    }
    
    const testData = {
      email,
      recipientName: recipientName || 'Test User'
    };
    
    const result = await sendTestEmail(testData);
    
    if (result.success) {
      res.json({
        success: true,
        message: 'Test email sent successfully',
        messageId: result.messageId
      });
    } else {
      res.status(500).json({
        success: false,
        message: 'Failed to send test email',
        error: result.error
      });
    }
  } catch (error) {
    console.error('Test email endpoint error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: error.message
    });
  }
});

module.exports = router;