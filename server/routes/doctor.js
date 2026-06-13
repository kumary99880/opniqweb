const express = require('express');

const router = express.Router();

const doctorAuth = require('../app/middlewares/doctorAuth');

const AuthController = require('../app/controllers/doctor/AuthController')
const AppointmentController = require('../app/controllers/doctor/AppointmentController')
const VideoController = require('../app/controllers/doctor/VideoController')
const DoctorController = require('../app/controllers/doctor/DoctorController')
const BranchController = require('../app/controllers/doctor/BranchController')
const doctorLeaveController = require('../app/controllers/doctor/doctorLeaveController')

const multer = require('multer')
 const upload = multer({ storage: multer.memoryStorage() });

//  appointment
router.get('/appointments', doctorAuth, AppointmentController.index);
router.get('/appointments/:id', doctorAuth, AppointmentController.show);
router.put('/appointments/:id', doctorAuth, AppointmentController.update);
router.patch('/appointments/:id', doctorAuth, AppointmentController.updateStatus);

// doctor
router.get('/doctors', doctorAuth, DoctorController.index);
router.get('/doctors/:id', doctorAuth, DoctorController.show);

// branch
router.get('/branch/:branch_id', doctorAuth, BranchController.getDoctorsByBranch);
// video
router.get('/videos', doctorAuth, VideoController.index)
router.get('/videos/:id', doctorAuth, VideoController.show)
router.patch('/videos/:id/visibility', doctorAuth, VideoController.visibilty)
router.patch('/videos/:id/likes', doctorAuth, VideoController.Likes)
router.delete('/videos/:id', doctorAuth, VideoController.delete)
router.post('/videos',doctorAuth, upload.fields([ { name: 'thumbnail', maxCount: 1 },{ name: 'video', maxCount: 1 } ]), VideoController.store);
router.put('/videos/:id',doctorAuth, upload.fields([ { name: 'thumbnail', maxCount: 1 },{ name: 'video', maxCount: 1 } ]), VideoController.update);


// leave controller
router.post('/leaves', doctorAuth, doctorLeaveController.addLeaveDate);
router.get('/leaves', doctorAuth, doctorLeaveController.listLeaves);
router.get('/leaves/:leaveId', doctorAuth, doctorLeaveController.show);
router.delete('/:doctorId/leaves/dates/:leaveId', doctorAuth, doctorLeaveController.delete);
router.put('/:doctorId/leaves/dates/:leaveId', doctorAuth, doctorLeaveController.update);
router.delete('/:id/leaves/:leaveId', doctorAuth, doctorLeaveController.deleteLeave);
router.post('/check-availability', doctorAuth, doctorLeaveController.checkAvailability);



router.post('/change-password',doctorAuth, AuthController.changePassword)
 module.exports = router;