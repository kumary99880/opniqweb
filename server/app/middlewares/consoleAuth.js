const passport = require('passport');
const Hospital = require('../models/Hospital');

const apiAuth = passport.authenticate('bearer', { session: false });

const consoleAuth = (req, res, next) => {
    apiAuth(req, res, async() => {
        console.log(req.user)
        if (req.user && req.user.role === 'Hospital Admin') {
            const hospital = await Hospital.findOne({ user_id: req.user._id });
            if (hospital) {
                req.hospital = hospital;
                return next();
            }
        }
        res.status(403).json({ message: 'Forbidden: Hospital Admins only' });
    });
};

module.exports = consoleAuth;