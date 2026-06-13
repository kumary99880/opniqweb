const { PutObjectCommand, S3Client } = require("@aws-sdk/client-s3");


exports.getS3Url = (name) => {
    if (name.startsWith(process.env.S3_URL)) {
        return name;
    }
    return process.env.S3_URL+'/'+name;
}




exports.uploadToS3 = async (req, file, path) => {
    const fileName=file.originalname;


    // generate random String if 6 characters
    const randomString= Math.random().toString(36).substring(2,8);
    const randomName=Date.now().toString()+'-'+randomString+'-'+fileName;

    const filePath='opiniq/'+path+'/'+randomName;
    const s3Client = new S3Client({region:'ap-south-1',credentials:{
        accessKeyId:process.env.AWS_ACCESS_KEY_ID,
        secretAccessKey:process.env.AWS_SECRET_ACCESS_KEY,
        
    }})
    try {
        await s3Client.send(
            new PutObjectCommand({
                Bucket: 'imerge-leadbuy1',
                Key:  filePath,
                Body: file.buffer,
                ContentType: file.mimetype,
            })
        );
        return filePath;
    } catch (error) {
        throw Error(error.message)
    }
}