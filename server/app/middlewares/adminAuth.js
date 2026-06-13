const passport = require('passport');

const apiAuth = passport.authenticate('bearer', { session: false });

const adminAuth = (req, res, next) => {
    apiAuth(req, res, () => {
        if (req.user && req.user.role === 'Admin') {
            // if(req.user.blocked){
            //     res.status(400).json({
            //         message:"User is blocked"
            //     })
            // }
            return next();
        }
        res.status(403).json({ message: 'Forbidden: Admins only' });
    });
};

module.exports = adminAuth;