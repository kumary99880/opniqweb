const Notification = require("../../models/Notification");

exports.index= async (req, res) => {
    try {
        const notifications = await Notification.paginate({user: req.user._id}, {
            page: req.query.page || 1,
            limit: req.query.limit || 10,
            lean: true
        });
        res.status(200).json({
            success: true,
            data: notifications,
            message: 'Notifications retrieved successfully'
        });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Server error', error: error.message });
    }
}