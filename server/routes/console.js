const express = require('express');

const router = express.Router();

const consoleAuth = require('../app/middlewares/consoleAuth');

const multer = require('multer')
 const upload = multer({ storage: multer.memoryStorage() });

const AppointmentController = require('../app/controllers/console/AppointmentController');
const BranchController = require('../app/controllers/console/BranchController');
const DoctorController = require('../app/controllers/console/DoctorController');
const OfferController = require('../app/controllers/console/OfferController');
const DashboardController = require('../app/controllers/console/DashboardController');
const ConsoleReportController = require('../app/controllers/console/ConsoleReportController');
const AuthController = require('../app/controllers/console/AuthController');
const PatientController = require('../app/controllers/console/PatientController');
const HospitalController = require('../app/controllers/console/HospitalController');



router.get('/appointments', consoleAuth, AppointmentController.index);
router.get('/appointments-downloads', consoleAuth, AppointmentController.downloadAppointmentExcel);
router.get('/appointments/:id', consoleAuth, AppointmentController.show);
router.patch('/appointments/:id', consoleAuth, AppointmentController.updateStatus);



router.get('/branches', consoleAuth, BranchController.index);

router.get('/branches/:id', consoleAuth, BranchController.show);
router.get('/branches/:id/patients', consoleAuth, BranchController.patientShowByBranchId);

// Hospital
router.get('/hospitals', consoleAuth, HospitalController.index);

// Doctor routes for hospital console
router.get('/doctors', consoleAuth, DoctorController.index);
router.get('/doctors/:id', consoleAuth, DoctorController.show);
router.post('/doctors', upload.single('profileImage'), consoleAuth, DoctorController.store);
router.put('/doctors/:id',upload.single('profileImage'), consoleAuth, DoctorController.update);
router.delete('/doctors/:id', consoleAuth, DoctorController.destroy);
router.patch('/doctors/:id/status', consoleAuth, DoctorController.updateStatus);
router.get('/branches/:branchId/doctors', consoleAuth, DoctorController.getByBranch);

// Patient routes for hospital console
router.get('/patients', consoleAuth, PatientController.index);
router.post('/patients', consoleAuth, PatientController.store);
router.get('/patients/:id', consoleAuth, PatientController.show);
router.put('/patients/:id', consoleAuth, PatientController.update);
router.delete('/patients/:id', consoleAuth, PatientController.delete);

// Dashboard routes for hospital console
router.get('/dashboard/statistics', consoleAuth, DashboardController.getStatistics);
router.get('/dashboard/activities', consoleAuth, DashboardController.getRecentActivities);
router.get('/dashboard/trends', consoleAuth, DashboardController.getAppointmentTrends);
router.get('/dashboard/departments', consoleAuth, DashboardController.getDepartmentStatistics);

// Report routes for hospital console
router.get('/reports/overview', consoleAuth, ConsoleReportController.getOverviewReport);
router.get('/reports/appointments', consoleAuth, ConsoleReportController.getAppointmentReport);
router.get('/reports/patients', consoleAuth, ConsoleReportController.getPatientReport);
router.get('/reports/departments', consoleAuth, ConsoleReportController.getDepartmentReport);
router.get('/reports/financial', consoleAuth, ConsoleReportController.getFinancialReport);
router.get('/download/cpal', consoleAuth, ConsoleReportController.downloadCpalFile);

// Offer routes for hospital console
router.get('/offers', consoleAuth, OfferController.index);
router.get('/offers/:id', consoleAuth, OfferController.show);
router.post('/offers', consoleAuth, upload.single('image'), OfferController.store);
router.put('/offers/:id', consoleAuth, upload.single('image'), OfferController.update);
router.delete('/offers/:id', consoleAuth, OfferController.destroy);
router.patch('/offers/:id/status', consoleAuth, OfferController.updateStatus);
router.get('/offer-statistics', consoleAuth, OfferController.getStatistics);

// Auth routes for console
router.post('/change-password', consoleAuth, AuthController.changePassword);

module.exports = router;