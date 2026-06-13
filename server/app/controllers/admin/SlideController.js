const { uploadToS3, getS3Url } = require("../../../config/s3upload");
const Slide = require("../../models/Slide");

exports.index = async (req, res) => {
    try {
        const slides = await Slide.find().paginate({
            page: req.query.page || 1,
            limit: req.query.limit || 10
        });
        for(let slide of slides.docs){
            slide.image = getS3Url(slide.image)
        }
        res.status(200).json({ success: true, data: slides });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
}


// store
exports.store = async (req, res) => {
    try {
        const image = req.file
        const slide = new Slide();
        slide.title = req.body.title;

        if (image) {
            imgPath = await uploadToS3(req, image, 'specialties')
            slide.image = imgPath
        }
        await slide.save();
        res.status(201).json({ success: true, message: 'Slide created successfully' });
    } catch (error) {
        if (error.name === 'ValidationError') {
            const messages = Object.values(error.errors).map(val => val.message);
            return res.status(400).json({ success: false, message: messages });
        }

        res.status(500).json({ success: false, message: 'Server error', error: error.message });
    }
}


// update
exports.update = async (req, res) => {
    try {
        const image = req.file
        const slide = await Slide.findById(req.params.id);
        if (!slide) {
            return res.status(404).json({ success: false, message: 'Slide not found' });
        }
        slide.title = req.body.title;

        if (image) {
            imgPath = await uploadToS3(req, image, 'specialties')
            slide.image = imgPath
        }
        await slide.save();
        res.status(200).json({ success: true, message: 'Slide updated successfully' });
    } catch (error) {
        if (error.name === 'ValidationError') {
            const messages = Object.values(error.errors).map(val => val.message);
            return res.status(400).json({ success: false, message: messages });
        }

        res.status(500).json({ success: false, message: 'Server error', error: error.message });
    }
}


// destroy
exports.destroy = async (req, res) => {
    try {
        const slide = await Slide.findById(req.params.id);
        if (!slide) {
            return res.status(404).json({ success: false, message: 'Slide not found' });
        }
        await slide.deleteOne();
        res.status(200).json({ success: true, message: 'Slide deleted successfully' });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
}

// show
exports.show = async (req, res) => {
    try {
        const slide = await Slide.findById(req.params.id);
        if (!slide) {
            return res.status(404).json({ success: false, message: 'Slide not found' });
        }
        res.status(200).json({ success: true, data: slide });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
}