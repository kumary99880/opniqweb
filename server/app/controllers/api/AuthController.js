const { getS3Url } = require("../../../config/s3upload");
const LoginActivity = require("../../models/LoginActivity");
const LoginReq = require("../../models/LoginReq");
const Token = require("../../models/Token");
const User = require("../../models/User")
var jwt = require('jsonwebtoken');
const { default: axios } = require("axios");
const NotificationToken = require("../../models/NotificationToken");





exports.sendOtp = async (req, res) => {
    try {
        const { phone } = req.body;

        // Validate phone: required and exactly 10 digits
        if (!phone || phone.length !== 10) {
            return res.status(400).json({
                success: false,
                message: 'Phone number is required and must be exactly 10 digits'
            });
        }

        let otp;
        if (phone === '9311911065') {
            otp = 1234;
        } else if (phone === '0000000000') {
            otp = 9999;
        } else if (phone === '1111111111') {
            otp = 9999;
        }
        else {
            otp = Math.floor(Math.random() * (9999 - 1000 + 1)) + 1000;
        }

        var seccode = 'fdj434jh1';

        if (req.body.seccode && req.body.seccode != null) {
            seccode = req.body.seccode;
        }

        // Send OTP SMS only if phone is not '9311911065'
        if (phone !== '9311911065' || phone !== '0000000000' || phone !== '1111111111') {
          

            const url = `https://pgapi.smartping.ai/fe/api/v1/send?username=imergotpg.trans&password=UImuq&unicode=false&from=IMERGE&to=${phone}&dltPrincipalEntityId=1701159091951662182&dltContentId=1707169605814075392&text=Dear%20Customer,%20Your%20OTP%20for%20account%20creation%20in%20iMerge%20Buddy%20is%20${otp}.%20Pls%20do%20not%20share%20OTP%20with%20anyone%20for%20security%20reason.%20iMerge%20${seccode}`

            try {
                await axios.get(url);
            } catch (error) {
                // Log error but do not fail the process since OTP generation is primary
                console.error('Error sending SMS:', error.message);
            }
        }

        // Check if a user with the given phone already exists
        const user = await User.findOne({ phone });

        if (user) {
            user.otp = otp;
            await user.save();
            return res.json({ success: true, isExist: true });
        } else {
            const lr = new LoginReq({ phone, otp });
            await lr.save();
            return res.json({ success: true, isExist: false });
        }
    } catch (err) {
        console.error(err);
        return res.status(500).json({ success: false, message: 'Internal Server Error' });
    }
};






exports.login = async (req, res) => {
    try {
        const { phone, otp } = req.body;

        const user = await User.findOne({ phone, otp }).lean();
        if (user) {
            const jwtToken = jwt.sign({ id: user._id }, process.env.JWT_SECRET)
            await Token.create({
                token: jwtToken,
                user_id: user._id
            })

            await LoginActivity.create({
                user_id: user._id,
                ip_address: req.ip
            })
            return res.json({
                success: true,
                message: 'Login success',
                user: user,
                token: jwtToken
            })
        } else {
            return res.json({
                success: false,
                message: 'Invalid OTP'
            })
        }
    } catch (error) {
        return res.json({
            success: false,
            message: error.message
        })
    }
}



exports.userInfo = async (req, res) => {
    try {
        const user = await User.findById(req.user._id).lean();
      
        return res.json({
            success: true,
            data: user
        })
    } catch (error) {
        return res.json({
            success: false,
            message: error.message
        })
    }
}







exports.verifyOtp = async (req, res) => {
    try {
        const { phone, otp } = req.body;
      
        const lr = await LoginReq.findOne
            ({
                phone
            }).sort({ _id: -1 }).lean();


            if (!lr) {
            return res.json({
                success: false,
                message: 'No OTP request found for this phone'
            });
        }

           
        if (lr.otp == otp) {
            return res.json({
                success: true
            })
        } else {
            return res.json({
                success: false,
                message: 'OTP Not Matched'
            })
        }
    }
    catch (error) {
        return res.json({
            success: false,
            message: error.message
        })
    }
}




exports.register = async (req, res) => {
    try {



        const { name, phone,dateOfBirth,username } = req.body;


      
      
        if (!name) {
            return res.json({
                success: false,
                message: 'Name is required'
            });
        }
        if (!phone) {
            return res.json({
                success: false,
                message: 'Phone is required'
            });
        }

         if (!username) {
            return res.json({
                success: false,
                message: 'username is required'
            });
        }
       
        const existingUser = await User.findOne({ phone });
        if (existingUser) {
            return res.json({
                success: false,
                message: 'Phone already exists'
            });
        }

        // Create a new user
        // const user = new User({
        //     name,
        //     email,
        //     age,
        //     username,
        //     phone,
        //     role: 'User',
        //     gender
        // });

        const user = new User()
        user.name = name;
       user.dateOfBirth = dateOfBirth;
        user.phone = phone;
        user.username = username;
        
        user.role = 'User';
        // console.log("---------",user)
        await user.save();

        // Generate JWT token
        const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET);


        await Token.create({
            token: token,
            user_id: user._id
        })


        // Create a login activity record
        const loginActivity = new LoginActivity({
            user_id: user._id,
            ip_address: req.ip
        });
        await loginActivity.save();

     

    

        return res.json({
            success: true,
            user,
            token
        });
    } catch (error) {
        return res.status(400).json({
            success: false,
            message: error.message
        });
    }
};




exports.logout = async (req, res) => {
    try {
        const user = req.user
        const notificationToken = await NotificationToken.findOne({
            token: req.body.ntoken,
            user: user._id
        })
        if (notificationToken) {
            await notificationToken.deleteOne()
        }
        res.json({
            success: true
        })
    } catch (error) {
        res.json({
            success: false,
            message: error.message
        })
    }
}


exports.updateProfile = async (req, res) => {
    try {
        const user = req.user
        const { name, email, phone, gender ,address,dateOfBirth} = req.body;
        if (name) {
            user.name = name;
        }
        if (email) {
            user.email = email;
        }
   
        if (gender) {
            user.gender = gender;
        }
        if (address) {
            user.address = address;
        }
        if (dateOfBirth) {
            user.dateOfBirth = dateOfBirth;
        }
        await user.save();
        res.json({
            success: true,
            user
        })
    } catch (error) {
        res.json({
            success: false,
            message: error.message
        })
    }
}