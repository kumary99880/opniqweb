const passport = require('passport');
const User = require('../app/models/User');
const BearerStrategy = require('passport-http-bearer');
const Token = require('../app/models/Token');
const Hospital = require('../app/models/Hospital');

passport.use(new BearerStrategy(
    function (token, done) {
        console.log('BearerStrategy',token)
        Token.findOne({ token: token }).then(async(token)=>{
            console.log('Token',token)
            if (!token) { return done(null, false); }
            const user = await User.findById(token.user_id).lean()
            user.hospital=await Hospital.findOne({user_id:user._id}).lean()
            if (!user) { return done(null, false); }
            return done(null, user, { scope: 'all' });
        }).catch(function (err) {
            return done(err);
        })

    }
))

