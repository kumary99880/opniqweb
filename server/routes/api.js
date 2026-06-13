const express = require('express');
const { body } = require('express-validator');

const router = express.Router();

const authController = require('../app/controllers/api/AuthController');
const specialityController = require('../app/controllers/api/SpecialityController');
const notificationController = require('../app/controllers/api/NotificationController');
const slideController = require('../app/controllers/api/SlideController');
const appointmentController = require('../app/controllers/api/AppointmentController');
const contactController = require('../app/controllers/ContactController');
const DoctorController = require('../app/controllers/api/DoctorController');
const BranchController = require('../app/controllers/api/BranchController');




const apiAuth = require('../app/middlewares/api');

router.post('/send-otp', authController.sendOtp);
router.post('/verify-otp', authController.verifyOtp);
router.post('/register', authController.register);
router.post('/login', authController.login);
router.get('/user-info' ,apiAuth, authController.userInfo);

// specialityController
router.get('/specialities' , specialityController.index);
router.get('/hospitals/spacilizeName' , specialityController.specializeNameByHospital);


router.get('/notifications' ,apiAuth, notificationController.index);
router.get('/slides' , slideController.index);
router.get('/appointments' ,apiAuth, appointmentController.index);
router.get('/appointments/:id' ,apiAuth, appointmentController.show);

router.get('/nearby-appointments' , appointmentController.nearbyAppointment);
router.post('/appointments' , appointmentController.store);
router.get('/hospitals/nearby' , appointmentController.nearByHospitals);

// BranchController
router.get('/doctors/branch/:id' , BranchController.show); 

router.put('/update-profile' ,apiAuth, authController.updateProfile);

// Contact form routes
router.post('/contact', [
  body('name')
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Name must be between 2 and 100 characters'),
  body('email')
    .isEmail()
    .normalizeEmail()
    .withMessage('Please provide a valid email address'),
  body('phone')
    .matches(/^[\+]?[1-9][\d]{0,15}$/)
    .withMessage('Please provide a valid phone number'),
  body('message')
    .trim()
    .isLength({ min: 10, max: 1000 })
    .withMessage('Message must be between 10 and 1000 characters')
], contactController.createEnquiry);

// Admin routes for contact enquiries (protected)
router.get('/contact-enquiries', apiAuth, contactController.getAllEnquiries);
router.get('/contact-enquiries/:id', apiAuth, contactController.getEnquiryById);
router.put('/contact-enquiries/:id', apiAuth, contactController.updateEnquiryStatus);
router.delete('/contact-enquiries/:id', apiAuth, contactController.deleteEnquiry);

// doctors
router.get('/doctors', apiAuth, DoctorController.index);
router.get('/doctors/:id', apiAuth, DoctorController.show);
router.get('/doctors/available',apiAuth, DoctorController.getAvailableSlotsByDay);

module.exports = router;
