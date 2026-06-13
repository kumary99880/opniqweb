const { getS3Url } = require("../../../config/s3upload");
const Doctor = require("../../models/Doctor");
const Hospital = require("../../models/Hospital");
const Specialty = require("../../models/Specialty");

exports.index= async (req, res) => {
    try {
        const specialities = await Specialty.find().lean();
        for(let speciality of specialities){
          
           speciality.intro = getSpecialtyIntro(speciality);


        }
        // get random 5 specialities
        const popularSpecialities = specialities.sort(() => Math.random() - 0.5).slice(0, 5);
        res.status(200).json({
            success: true,
            data: specialities,
            popular: popularSpecialities,
            message: 'Specialities retrieved successfully'
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Server error',
            error: error.message
        });
    }
}


 function getSpecialtyIntro(specialty) {
    switch (specialty.name) {
      case 'General':
        return 'Schedule a general check-up with our experienced physicians.';
      case 'Cardiology':
        return 'Our cardiologists provide comprehensive heart care services.';
      case 'Dentistry':
        return 'Our dental specialists offer complete oral health services.';
      case 'Eye':
        return 'Our ophthalmologists provide complete eye care services.';
      case 'Ortho':
        return 'Our orthopedic specialists treat bone and joint conditions.';
      case 'Psych':
        return 'Our psychiatrists provide mental health support and treatment.';
      case 'Pediatrics':
        return 'Our pediatricians provide specialized care for children.';
      case 'Medicine':
        return 'Our specialists provide comprehensive medical care.';
      case 'Vaccination':
        return 'Schedule your vaccination with our healthcare professionals.';
      case 'Lab':
        return 'Book your lab tests with our certified technicians.';
      default:
        return 'Schedule an appointment with our healthcare professionals.';
    }
  };


  exports.specializeNameByHospital = async(req,res)=>{
    try {
      const {spacilizeName} = req.body;
      const hospitals = await Doctor.find({specialization:spacilizeName})

      if(!hospitals){
        res.status(400).json({
          success:false,
          message:"no found Hospital"
        })
      }

      res.status(200).json({
        success:true,
        data:hospitals
      })
      
    } catch (error) {
      res.status(500).json({
        success:false,
        message:error.message
      })
    }
  }