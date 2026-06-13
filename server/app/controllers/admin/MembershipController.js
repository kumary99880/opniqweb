const Membership = require("../../models/Membership");


// CREATE PACKAGE
exports.store = async (req, res) => {
  try {
    const {price,selling_price} = req.body;

     if(price < selling_price){
      res.status(400).json({
        success:false,
        message:"Price must be greater than Selling Price."
      })
    }

    const membership = await Membership.create(req.body);

    res.status(201).json({
      success: true,
      data: membership
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// GET ALL PACKAGES
exports.index = async (req, res) => { 
  try {
    const query = {}; 

    const options = {
      page: parseInt(req.query.page) || 1,
      limit: parseInt(req.query.limit) || 10,
      sort: { createdAt: -1 }, 
      lean: true,
    };

    const memberships = await Membership.paginate(query, options);

    res.status(200).json({
      success: true,
      data: memberships,  
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};


// GET PACKAGE BY ID
exports.show = async (req, res) => {
  try {
    const membership = await Membership.findById(req.params.id);

    if (!membership) {
      return res.status(404).json({ success: false, message: "Not Found" });
    }

    res.status(200).json({
      success: true,
      data: membership
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// UPDATE PACKAGE
exports.update = async (req, res) => {
  try {
    const membership = await Membership.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true }
    );

    res.status(200).json({
      success: true,
      data: membership
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// DELETE PACKAGE
exports.delete = async (req, res) => {
  try {
    await Membership.findByIdAndDelete(req.params.id);

    res.status(200).json({
      success: true,
      message: "Membership deleted"
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
