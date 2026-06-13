  const mongoose = require("mongoose");
  const mongoosePaginate = require('mongoose-paginate-v2');

  const MembershipSchema = new mongoose.Schema({
    name: { type: String, required: true },          // Budget / Economy / Premium
    price: { type: Number, required: true },
    selling_price: { type: Number },

     discount: { type: Number },

    freeServices: {
      diagnosticCoupons: Number,     // 10, 20, 35
      homeSampleCollection: Number,  // 3, 5, 6 times
      teleconsultation: Number,
      dietitianConsultation: Number,
      dentalCheckup: Number,
      woodPressedOil: String         // "1 Litre", "3 Litre"
    },

    discounts: {
      bloodTests: String,            // "Upto 70%"
      doctorConsultation: String,    // "10%"
      pharmacy: String,              // "Upto 15%"
      nursing: String,
      hospitalisation: String,
      woodPressedOil: String
    }
  }, { timestamps: true });

  MembershipSchema.plugin(mongoosePaginate)

  // 🔥 pre-save hook for automatic discount percentage
MembershipSchema.pre("save", function (next) {
  if (this.selling_price && this.price) {
    const diff = this.selling_price - this.price;

    // calculate percentage
    this.discount = Math.round((diff / this.selling_price) * 100);
  }
  next();
});

  module.exports = mongoose.model("Membership", MembershipSchema);
