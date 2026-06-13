const Offer = require('../../models/Offer');
const Hospital = require('../../models/Hospital');
const { uploadToS3, getS3Url } = require('../../../config/s3upload');

// Get all offers
exports.index = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;
    
    // Build query based on user role
    let query = {};
    if (req.user.role === 'hospital_admin') {
      query.hospital = req.user.hospital;
    }
    
    // Add status filter if provided
    if (req.query.status) {
      query.status = req.query.status;
    }
    
    // Add search functionality
    if (req.query.search) {
      query.$or = [
        { title: { $regex: req.query.search, $options: 'i' } },
        { description: { $regex: req.query.search, $options: 'i' } }
      ];
    }

    const offers = await Offer.find(query)
      .populate('hospital', 'name')
      .populate('createdBy', 'firstName lastName')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean();

    const total = await Offer.countDocuments(query);

    // Get statistics
    const stats = await Offer.aggregate([
      { $match: query },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 }
        }
      }
    ]);

    const statistics = {
      total,
      active: stats.find(s => s._id === 'active')?.count || 0,
      inactive: stats.find(s => s._id === 'inactive')?.count || 0,
      expired: stats.find(s => s._id === 'expired')?.count || 0
    };

    for(let offer of offers){
      offer.image = getS3Url(offer.image);
    }

    res.status(200).json({
      success: true,
      data: offers,
     
      statistics
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};

// Get single offer
exports.show = async (req, res) => {
  try {
    let query = { _id: req.params.id };
    
    // Restrict hospital admins to their own offers
    if (req.user.role === 'hospital_admin') {
      query.hospital = req.user.hospital;
    }

    const offer = await Offer.findOne(query)
      .populate('hospital', 'name address city state')
      .populate('createdBy', 'firstName lastName email')
      .lean();

      if(offer.image){
        offer.image = getS3Url(offer.image);
      }
    if (!offer) {
      return res.status(404).json({ success: false, message: 'Offer not found' });
    }

    res.status(200).json({ success: true, data: offer });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};

// Create new offer
exports.store = async (req, res) => {
  try {
    const { title, description, valid_till } = req.body;

    // Validate required fields
    if (!title  || !description || !valid_till) {
      return res.status(400).json({
        success: false,
        message: 'All fields are required: title, image, description, valid_till'
      });
    }

    // Validate valid_till date
    const validTillDate = new Date(valid_till);
    if (validTillDate <= new Date()) {
      return res.status(400).json({
        success: false,
        message: 'Valid till date must be in the future'
      });
    }

    // Determine hospital based on user role
    let hospitalId;
    if (req.user.role === 'hospital_admin') {
      hospitalId = req.user.hospital;
    } else if (req.body.hospital) {
      hospitalId = req.body.hospital;
    } else {
      return res.status(400).json({
        success: false,
        message: 'Hospital is required'
      });
    }

    // Verify hospital exists
    const hospital = await Hospital.findById(hospitalId);
    if (!hospital) {
      return res.status(404).json({ success: false, message: 'Hospital not found' });
    }

      const image = req.file
      let imgPath = ''
       if (image) {
            imgPath = await uploadToS3(req, image, 'specialties')
           
        }

    const offer = new Offer({
      title,
      image: imgPath,
      description,
      valid_till: validTillDate,
      hospital: hospitalId,
      createdBy: req.user._id
    });

    await offer.save();

    // Populate the response
    await offer.populate('hospital', 'name');
    await offer.populate('createdBy', 'firstName lastName');

    res.status(201).json({
      success: true,
      data: offer,
      message: 'Offer created successfully'
    });
  } catch (error) {
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map(val => val.message);
      return res.status(400).json({ success: false, message: messages });
    }

    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};

// Update offer
exports.update = async (req, res) => {
  try {
    let query = { _id: req.params.id };
    
    // Restrict hospital admins to their own offers
    if (req.user.role === 'hospital_admin') {
      query.hospital = req.user.hospital;
    }

    const offer = await Offer.findOne(query);

    if (!offer) {
      return res.status(404).json({ success: false, message: 'Offer not found' });
    }

    // Validate valid_till date if provided
    if (req.body.valid_till) {
      const validTillDate = new Date(req.body.valid_till);
      if (validTillDate <= new Date()) {
        return res.status(400).json({
          success: false,
          message: 'Valid till date must be in the future'
        });
      }
    }

    // Update fields
    const updatedOffer = await Offer.findByIdAndUpdate(
      req.params.id,
      { ...req.body, updatedAt: Date.now() },
      { new: true, runValidators: true }
    )
      .populate('hospital', 'name')
      .populate('createdBy', 'firstName lastName');

    res.status(200).json({
      success: true,
      data: updatedOffer,
      message: 'Offer updated successfully'
    });
  } catch (error) {
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map(val => val.message);
      return res.status(400).json({ success: false, message: messages });
    }

    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};

// Delete offer
exports.destroy = async (req, res) => {
  try {
    let query = { _id: req.params.id };
    
    // Restrict hospital admins to their own offers
    if (req.user.role === 'hospital_admin') {
      query.hospital = req.user.hospital;
    }

    const offer = await Offer.findOne(query);

    if (!offer) {
      return res.status(404).json({ success: false, message: 'Offer not found' });
    }

    await Offer.findByIdAndDelete(req.params.id);

    res.status(200).json({ success: true, message: 'Offer deleted successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};

// Update offer status
exports.updateStatus = async (req, res) => {
  try {
    const { status } = req.body;
    
    if (!['active', 'inactive', 'expired'].includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid status. Must be active, inactive, or expired'
      });
    }

    let query = { _id: req.params.id };
    
    // Restrict hospital admins to their own offers
    if (req.user.role === 'hospital_admin') {
      query.hospital = req.user.hospital;
    }

    const offer = await Offer.findOne(query);

    if (!offer) {
      return res.status(404).json({ success: false, message: 'Offer not found' });
    }

    offer.status = status;
    offer.updatedAt = Date.now();
    await offer.save();

    res.status(200).json({
      success: true,
      data: offer,
      message: 'Offer status updated successfully'
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};

// Get offer statistics
exports.getStatistics = async (req, res) => {
  try {
    let matchQuery = {};
    if (req.user.role === 'hospital_admin') {
      matchQuery.hospital = req.user.hospital;
    }

    const stats = await Offer.aggregate([
      { $match: matchQuery },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 }
        }
      }
    ]);

    const totalOffers = await Offer.countDocuments(matchQuery);
    const activeOffers = stats.find(s => s._id === 'active')?.count || 0;
    const inactiveOffers = stats.find(s => s._id === 'inactive')?.count || 0;
    const expiredOffers = stats.find(s => s._id === 'expired')?.count || 0;

    // Get offers expiring soon (within 7 days)
    const expiringSoon = await Offer.countDocuments({
      ...matchQuery,
      status: 'active',
      valid_till: {
        $gte: new Date(),
        $lte: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
      }
    });

    res.status(200).json({
      success: true,
      data: {
        total: totalOffers,
        active: activeOffers,
        inactive: inactiveOffers,
        expired: expiredOffers,
        expiring_soon: expiringSoon
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};