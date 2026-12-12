const express = require("express");
const User = require("../models/userSchema");
const {createUser, getAllUsers, getUserById, updateUser, deleteUser, login, verifyEmail, googleAuth, followUser} = require("../controllers/userController");
const route = express.Router();
const verifyUser = require("../middlewares/auth");
const upload = require("../utils/multer");

// console.log("user")

route.post("/signup", createUser);

route.post("/signin", login)

route.get("/users" , getAllUsers);

route.get("/users/:username" , getUserById)

route.patch("/users/:id", verifyUser, upload.single("profilePic"), updateUser);

route.delete("/users/:id", verifyUser, deleteUser);

//email / token verificartion
route.get("/verify-email/:verificationToken", verifyEmail)

//google auth route
route.post("/google-auth", googleAuth)

//followCreator / unfollow
route.patch("/follow/:id", verifyUser, followUser)


module.exports = route;