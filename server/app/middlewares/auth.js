const passport = require('passport');
const Hospital = require('../models/Hospital');

const apiAuth = passport.authenticate('bearer', { session: false });

const auth = (req, res, next) => {
    apiAuth(req, res, async () => {
        console.log(req.user)
        return next();

    });
};

module.exports = auth;