const passport = require('passport');
const Doctor = require('../models/Doctor');


const apiAuth = passport.authenticate('bearer', { session: false });

const doctorAuth = (req, res, next) => {
    apiAuth(req, res, async() => {
        console.log(req.user)
        if (req.user && req.user.role === 'Doctor') {
            const doctor = await Doctor.findOne({ user_id: req.user._id });
            if (doctor) {
                req.doctor = doctor;
                return next();
            }
        }
        res.status(403).json({ message: 'Forbidden: Doctors only' });
    });
};

module.exports = doctorAuth;