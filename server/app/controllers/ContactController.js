const ContactEnquiry = require('../models/ContactEnquiry');
const { validationResult } = require('express-validator');

class ContactController {
  
  // Create a new contact enquiry
  async createEnquiry(req, res) {
    try {
      // Check for validation errors
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          message: 'Validation failed',
          errors: errors.array()
        });
      }

      const { name, email, phone, message } = req.body;

      // Create new contact enquiry
      const contactEnquiry = new ContactEnquiry({
        name,
        email,
        phone,
        message
      });

      // Save to database
      const savedEnquiry = await contactEnquiry.save();

      res.status(201).json({
        success: true,
        message: 'Contact enquiry submitted successfully',
        data: {
          id: savedEnquiry._id,
          name: savedEnquiry.name,
          email: savedEnquiry.email,
          createdAt: savedEnquiry.createdAt
        }
      });

    } catch (error) {
      console.error('Error creating contact enquiry:', error);
      
      // Handle mongoose validation errors
      if (error.name === 'ValidationError') {
        const validationErrors = Object.values(error.errors).map(err => ({
          field: err.path,
          message: err.message
        }));
        
        return res.status(400).json({
          success: false,
          message: 'Validation failed',
          errors: validationErrors
        });
      }

      res.status(500).json({
        success: false,
        message: 'Internal server error. Please try again later.'
      });
    }
  }

  // Get all contact enquiries (for admin)
  async getAllEnquiries(req, res) {
    try {
      const page = parseInt(req.query.page) || 1;
      const limit = parseInt(req.query.limit) || 10;
      const status = req.query.status;
      const skip = (page - 1) * limit;

      // Build query
      let query = {};
      if (status) {
        query.status = status;
      }

      // Get enquiries with pagination
      const enquiries = await ContactEnquiry.find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit);

      // Get total count for pagination
      const total = await ContactEnquiry.countDocuments(query);

      res.status(200).json({
        success: true,
        data: enquiries,
        pagination: {
          page,
          limit,
          total,
          pages: Math.ceil(total / limit)
        }
      });

    } catch (error) {
      console.error('Error fetching contact enquiries:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error'
      });
    }
  }

  // Get single contact enquiry by ID
  async getEnquiryById(req, res) {
    try {
      const { id } = req.params;

      const enquiry = await ContactEnquiry.findById(id);

      if (!enquiry) {
        return res.status(404).json({
          success: false,
          message: 'Contact enquiry not found'
        });
      }

      res.status(200).json({
        success: true,
        data: enquiry
      });

    } catch (error) {
      console.error('Error fetching contact enquiry:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error'
      });
    }
  }

  // Update enquiry status (for admin)
  async updateEnquiryStatus(req, res) {
    try {
      const { id } = req.params;
      const { status, isRead } = req.body;

      const updateData = {};
      if (status) updateData.status = status;
      if (typeof isRead === 'boolean') updateData.isRead = isRead;

      const enquiry = await ContactEnquiry.findByIdAndUpdate(
        id,
        updateData,
        { new: true, runValidators: true }
      );

      if (!enquiry) {
        return res.status(404).json({
          success: false,
          message: 'Contact enquiry not found'
        });
      }

      res.status(200).json({
        success: true,
        message: 'Enquiry updated successfully',
        data: enquiry
      });

    } catch (error) {
      console.error('Error updating contact enquiry:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error'
      });
    }
  }

  // Delete contact enquiry (for admin)
  async deleteEnquiry(req, res) {
    try {
      const { id } = req.params;

      const enquiry = await ContactEnquiry.findByIdAndDelete(id);

      if (!enquiry) {
        return res.status(404).json({
          success: false,
          message: 'Contact enquiry not found'
        });
      }

      res.status(200).json({
        success: true,
        message: 'Contact enquiry deleted successfully'
      });

    } catch (error) {
      console.error('Error deleting contact enquiry:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error'
      });
    }
  }
}

module.exports = new ContactController();