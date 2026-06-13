const mongoose = require('mongoose');


const connectDB = async () => {
    try {
        const conn = await mongoose.connect(process.env.MONGODB_URL, {
        })
        console.log(`MongoDB connected: ${conn.connection.host}`)
        // conn.doctors.dropIndex("email_1");
        // conn.doctors.dropIndex("licenseNumber_1");
    } catch (error) {
        console.log(`Error: ${error.message}`)
        process.exit(1)
    }
}

module.exports = connectDB