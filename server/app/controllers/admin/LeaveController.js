const Doctor = require("../../models/Doctor");

exports.show = async (req, res) => {
    try {
        const doctorId = req.params.doctorId;

        const doctor = await Doctor.findById(doctorId)
            .select("name leaveDates leaveRanges weeklyLeave");

        if (!doctor) {
            return res.status(404).json({
                success: false,
                message: "Doctor not found"
            });
        }

        res.status(200).json({
            success: true,
            data: {
                doctorId: doctorId,
                doctorName: doctor.name,
                leaveDates: doctor.leaveDates,       // single day leaves
                leaveRanges: doctor.leaveRanges,     // multi day leaves
                weeklyLeave: doctor.weeklyLeave      // weekly pattern
            }
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        })
    }
}
