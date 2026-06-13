const { uploadToS3, getS3Url } = require('../../../config/s3upload');
const Specialty = require('../../models/Specialty');

// Get all specialties with pagination and filters
exports.index = async (req, res) => {
  try {
    const { page = 1, limit = 10, search, status } = req.query;
    
    // Build query
    const query = {};
    
    // Add status filter if provided
    if (status && status !== 'all') {
      query.status = status;
    }
    
    // Add search filter if provided
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } }
      ];
    }
    
    // Set pagination options
    const options = {
      page: parseInt(page, 10),
      limit: parseInt(limit, 10),
    };
    
    // Execute query with pagination
    const specialties = await Specialty.paginate(query, options);
    
    for (const specialty of specialties.docs) {
      if (specialty.image) {
        specialty.image = getS3Url(specialty.image)
      }
    }
    return res.json({
      success: true,
      data: specialties
    });
  } catch (error) {
    console.error('Error fetching specialties:', error);
    return res.status(500).json({
      success: false,
      message: 'Error fetching specialties',
      error: error.message
    });
  }
};

// Get a single specialty by ID
exports.show = async (req, res) => {
  try {
    const specialty = await Specialty.findById(req.params.id);
    
    if (!specialty) {
      return res.status(404).json({
        success: false,
        message: 'Specialty not found'
      });
    }
    
    return res.json({
      success: true,
      data: specialty
    });
  } catch (error) {
    console.error('Error fetching specialty:', error);
    return res.status(500).json({
      success: false,
      message: 'Error fetching specialty',
      error: error.message
    });
  }
};

// Create a new specialty
exports.store = async (req, res) => {
  try {
    const { name, description, status,iconName } = req.body;
    // Validate required fields
    if (!name) {
      return res.status(400).json({
        success: false,
        message: 'Name is required'
      });
    }
    
    // Check if specialty with same name already exists
    const existingSpecialty = await Specialty.findOne({ name });
    if (existingSpecialty) {
      return res.status(400).json({
        success: false,
        message: 'Specialty with this name already exists'
      });
    }
    
    // Create new specialty
    const specialty = new Specialty()
    specialty.name = name
    specialty.description = description
    specialty.iconName = iconName || 'Home'
    specialty.status = status || 'active'
   
    
    await specialty.save();
    
    return res.status(201).json({
      success: true,
      message: 'Specialty created successfully',
      data: specialty
    });
  } catch (error) {
    console.error('Error creating specialty:', error);
    return res.status(500).json({
      success: false,
      message: 'Error creating specialty',
      error: error.message
    });
  }
};

// Update an existing specialty
exports.update = async (req, res) => {
  try {
    const { name, description, status,iconName } = req.body;
    
    // Find specialty
    const specialty = await Specialty.findById(req.params.id);
    
    if (!specialty) {
      return res.status(404).json({
        success: false,
        message: 'Specialty not found'
      });
    }
    
    // Check if name is being changed and if new name already exists
    if (name && name !== specialty.name) {
      const existingSpecialty = await Specialty.findOne({ name });
      if (existingSpecialty) {
        return res.status(400).json({
          success: false,
          message: 'Specialty with this name already exists'
        });
      }
    }
    
    // Update fields
    if (name) specialty.name = name;
    if (description !== undefined) specialty.description = description;
    if (status) specialty.status = status;
    
    specialty.iconName = iconName || 'Home'
    await specialty.save();
    
    return res.json({
      success: true,
      message: 'Specialty updated successfully',
      data: specialty
    });
  } catch (error) {
    console.error('Error updating specialty:', error);
    return res.status(500).json({
      success: false,
      message: 'Error updating specialty',
      error: error.message
    });
  }
};

// Delete a specialty
exports.destroy = async (req, res) => {
  try {
    const specialty = await Specialty.findById(req.params.id);
    
    if (!specialty) {
      return res.status(404).json({
        success: false,
        message: 'Specialty not found'
      });
    }
    
    await Specialty.deleteOne({ _id: req.params.id });
    
    return res.json({
      success: true,
      message: 'Specialty deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting specialty:', error);
    return res.status(500).json({
      success: false,
      message: 'Error deleting specialty',
      error: error.message
    });
  }
};

// Update specialty status
exports.updateStatus = async (req, res) => {
  try {
    const { status } = req.body;
    
    if (!status || !['active', 'inactive'].includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Valid status (active/inactive) is required'
      });
    }
    
    const specialty = await Specialty.findById(req.params.id);
    
    if (!specialty) {
      return res.status(404).json({
        success: false,
        message: 'Specialty not found'
      });
    }
    
    specialty.status = status;
    specialty.updatedAt = Date.now();
    
    await specialty.save();
    
    return res.json({
      success: true,
      message: 'Specialty status updated successfully',
      data: specialty
    });
  } catch (error) {
    console.error('Error updating specialty status:', error);
    return res.status(500).json({
      success: false,
      message: 'Error updating specialty status',
      error: error.message
    });
  }
};