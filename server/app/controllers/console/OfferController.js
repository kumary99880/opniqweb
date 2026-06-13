const { getS3Url, uploadToS3 } = require('../../../config/s3upload');
const Hospital = require('../../models/Hospital');
const Offer = require('../../models/Offer');

// Get all offers for console
exports.index = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;
    
    // Build query - restrict hospital users to their own offers
    let query = {};
    
    // Hospital users can only see their own offers
    if (req.hospital) {
      query.hospital = req.hospital._id;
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

    const offers = await Offer.paginate(query, {
      page,
      limit,
      sort: { createdAt: -1 },
      populate: [
        { path: 'hospital', select: 'name address city state' },
        { path: 'createdBy', select: 'firstName lastName' }
      ]
    });

    const total = offers.total;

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

      for(let offer of offers.docs){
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

// Get single offer for console
exports.show = async (req, res) => {
  try {
    let query = { _id: req.params.id };
    
    // Hospital users can only view their own offers
    if (req.hospital) {
      query.hospital = req.hospital._id;
    }

    const offer = await Offer.findOne(query)
      .populate('hospital', 'name address city state phone email')
      .populate('createdBy', 'firstName lastName email')
      .lean();

    if (!offer) {
      return res.status(404).json({ success: false, message: 'Offer not found' });
    }

    res.status(200).json({ success: true, data: offer });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};

// Get offer statistics for console
exports.getStatistics = async (req, res) => {
  try {
    let matchQuery = {};
    
    // Hospital users can only see statistics for their own offers
    if (req.hospital) {
      matchQuery.hospital = req.hospital._id;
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

    // Get offers by hospital
    const offersByHospital = await Offer.aggregate([
      { $match: matchQuery },
      {
        $group: {
          _id: '$hospital',
          count: { $sum: 1 }
        }
      },
      {
        $lookup: {
          from: 'hospitals',
          localField: '_id',
          foreignField: '_id',
          as: 'hospital'
        }
      },
      {
        $unwind: '$hospital'
      },
      {
        $project: {
          hospital_name: '$hospital.name',
          count: 1
        }
      },
      { $sort: { count: -1 } },
      { $limit: 10 }
    ]);

    res.status(200).json({
      success: true,
      data: {
        total: totalOffers,
        active: activeOffers,
        inactive: inactiveOffers,
        expired: expiredOffers,
        expiring_soon: expiringSoon,
        by_hospital: offersByHospital
      }
    });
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
    const hospital = req.hospital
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
      hospital: hospital._id,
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



// Update offer for console
exports.update = async (req, res) => {
  try {
    let query = { _id: req.params.id };
    
    // Hospital users can only update their own offers
    if (req.hospital) {
      query.hospital = req.hospital._id;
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

// Delete offer for console
exports.destroy = async (req, res) => {
  try {
    let query = { _id: req.params.id };
    
    // Hospital users can only delete their own offers
    if (req.hospital) {
      query.hospital = req.hospital._id;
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

// Update offer status for console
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
    
    // Hospital users can only update status of their own offers
    if (req.hospital) {
      query.hospital = req.hospital._id;
    }

    const offer = await Offer.findOne(query);

    if (!offer) {
      return res.status(404).json({ success: false, message: 'Offer not found' });
    }

    offer.status = status;
    offer.updatedAt = Date.now();
    await offer.save();

    await offer.populate('hospital', 'name');
    await offer.populate('createdBy', 'firstName lastName');

    res.status(200).json({ 
      success: true, 
      data: offer, 
      message: 'Offer status updated successfully' 
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};