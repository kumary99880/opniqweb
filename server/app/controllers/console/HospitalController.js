const Hospital = require("../../models/Hospital");

exports.index = async (req, res) => {
  try {
    // Pagination options
    const options = {
      page: parseInt(req.query.page, 10) || 1,
      limit: parseInt(req.query.limit, 10) || 10,
      sort: { createdAt: -1 },
      lean: true
    };
    
    // Filter options
    const query = {};
    
    // Add status filter if provided
    if (req.query.status && ['active', 'inactive'].includes(req.query.status)) {
      query.status = req.query.status;
    }
    
    // Add search by name, city, or email if provided
    if (req.query.search) {
      query.$or = [
        { name: { $regex: req.query.search, $options: 'i' } },
        { city: { $regex: req.query.search, $options: 'i' } },
        { email: { $regex: req.query.search, $options: 'i' } }
      ];
    }
    
    // Add specialty filter if provided
    if (req.query.specialty) {
      query.specialties = { $in: [req.query.specialty] };
    }
    
    const result = await Hospital.paginate(query, options);
    
    res.status(200).json({
      success: true,
      data: result
    })
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};
