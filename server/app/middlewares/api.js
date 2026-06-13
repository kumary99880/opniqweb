const passport = require('passport');


const apiAuth=passport.authenticate('bearer', {session: false})



module.exports=apiAuth