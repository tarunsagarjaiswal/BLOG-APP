const express = require("express");
const {
  createUser,
  getAllUsers,
  getUserById,
  updateUser,
  deleteUser,
  login,
  verifyEmail,
  googleAuth,
  followUser,
  changeLikedSavedBlog,
} = require("../controllers/userController");
const verifyUser = require("../middlewares/auth");
const upload = require("../utils/multer");

const route = express.Router();

// Authentication
route.post("/signup", createUser);
route.post("/signin", login);
route.get("/verify-email/:verificationToken", verifyEmail);
route.post("/google-auth", googleAuth);

// User Profile & Management
route.get("/users", getAllUsers);
route.get("/users/:username", getUserById);
route.patch("/users/:id", verifyUser, upload.single("profilePic"), updateUser);
route.delete("/users/:id", verifyUser, deleteUser);

// Social & Visibility Settings
route.patch("/follow/:id", verifyUser, followUser);
route.patch(
  "/change-liked-saved-blog-visibilty",
  verifyUser,
  changeLikedSavedBlog
);

module.exports = route;