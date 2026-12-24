const mongoose = require("mongoose");

async function dbConnect() {
  try {
    await mongoose.connect(process.env.DB_URI);
    console.log("DB connected successfully");
  } catch (error) {
    console.log("Error while connecting DB");
    console.log(error);
  }
}

module.exports = dbConnect;