const Branch = require("../../models/Branch");
const Doctor = require("../../models/Doctor");

exports.getDoctorsByBranch = async (req, res) => {
  try {
    const { branch_id } = req.params;

    // ✅ Validate branch ID
    if (!branch_id) {
      return res.status(400).json({
        success: false,
        message: "branch_id is required",
      });
    }

    // ✅ Check if branch exists
    const branch = await Branch.findById(branch_id);
    if (!branch) {
      return res.status(404).json({
        success: false,
        message: "Branch not found",
      });
    }

    // ✅ Find doctors belonging to this branch
    const doctors = await Doctor.find({ branch_id })
      .select("name specialization qualification consultationFee experience profileImage status") // only essential fields
      .populate({
        path: "hospital_id",
        select: "name", // include hospital name
      });

    if (!doctors.length) {
      return res.status(404).json({
        success: false,
        message: "No doctors found for this branch",
      });
    }

    // ✅ Response
    return res.status(200).json({
      success: true,
      branch: {
        _id: branch._id,
        name: branch.name,
        address: branch.address,
        city: branch.city,
      },
      count: doctors.length,
      data: doctors,
    });
  } catch (error) {
    console.error("Error fetching doctors by branch:", error);
    return res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message,
    });
  }
};