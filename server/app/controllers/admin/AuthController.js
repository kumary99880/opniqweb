const LoginActivity = require("../../models/LoginActivity")
const Token = require("../../models/Token")
const User = require("../../models/User")


const bcrypt = require('bcrypt');
var jwt = require('jsonwebtoken');

exports.login = async (req, res) => {
    try {
        const user = await User.findOne({
            username: req.body.username,
        })
        if (user) {
            if (bcrypt.compareSync(req.body.password, user.password)) {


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
                    message: 'Invalid password'
                })
            }
        } else {
            return res.json({
                success: false,
                message: 'No user found'
            })
        }
    } catch (error) {
        return res.json({
            success: false,
            message: error.message
        })
    }
}


exports.userInfo=async(req,res)=>{
    try {
        const user=req.user
        if(user){
            return res.json({
                success:true,
                data:user
            })
        }else{
            return res.json({
                success:false,
                message:'No user found'
            })
        }
    } catch (error) {
        return res.json({
            success:false,
            message:error.message
        })
    }
}


exports.register=async(req,res)=>{
    try {
        const user=await User.create({
            ...req.body,
            role:'Admin'
        })
        return res.json({
            success:true,
            data:user
        })
    } catch (error) {
        return res.json({
            success:false,
            message:error.message
        })
    }
}