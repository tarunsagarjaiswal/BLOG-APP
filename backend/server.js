// Load .env variables FIRST before importing any routes/controllers
require("dotenv").config();

const express = require("express");
const cors = require("cors");
const dbConnect = require("./config/dbConnect");
const cloudinaryConfig = require("./config/cloudinaryConfig");
const userRoute = require("./routes/userRoutes");
const blogRoute = require("./routes/blogRoutes");

const app = express();

// Allow frontend origin from .env (falls back to local Vite port)
app.use(
  cors({
    origin: process.env.FRONTEND_URL || "http://localhost:5173",
    credentials: true,
  })
);

app.use(express.json());

// Simple health-check route to verify server is live after deployment
app.get("/", (req, res) => {
  return res.status(200).json({
    success: true,
    message: "Blog App backend is running",
  });
});

// Routes
app.use("/api/v1", userRoute);
app.use("/api/v1", blogRoute);

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Server started on port ${PORT}`);
  dbConnect();
  cloudinaryConfig();
});