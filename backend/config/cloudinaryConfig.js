const cloudinary = require("cloudinary").v2;

function cloudinaryConfig() {
  try {
    cloudinary.config({
      cloud_name: process.env.CLOUD_NAME,
      api_key: process.env.CLOUDINARY_API_KEY,
      api_secret: process.env.CLOUDINARY_API_SECRET,
    });
    console.log("Cloudinary setup successful");
  } catch (error) {
    console.log("Error while setting up Cloudinary");
    console.log(error);
  }
}

module.exports = cloudinaryConfig;