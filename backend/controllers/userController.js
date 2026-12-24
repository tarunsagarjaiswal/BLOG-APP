const User = require("../models/userSchema");
const bcrypt = require("bcrypt");
const ShortUniqueId = require("short-unique-id");
const { initializeApp, cert, getApps } = require("firebase-admin/app");
const { getAuth } = require("firebase-admin/auth");
const { generateJWT, verifyJWT } = require("../utils/generateToken");
const transporter = require("../utils/transporter");
const { deleteFromCloudinary, uploadImage } = require("../utils/uploadImages");

const { randomUUID } = new ShortUniqueId({ length: 10 });

// Initialize Firebase Admin only once
if (getApps().length === 0) {
  initializeApp({
    credential: cert({
      type: process.env.FIREBASE_TYPE,
      project_id: process.env.FIREBASE_PROJECT_ID,
      private_key_id: process.env.FIREBASE_PRIVATE_KEY_ID,
      private_key: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, "\n"),
      client_email: process.env.FIREBASE_CLIENT_EMAIL,
      client_id: process.env.FIREBASE_CLIENT_ID,
      auth_uri: process.env.FIREBASE_AUTH_URI,
      token_uri: process.env.FIREBASE_TOKEN_URI,
      auth_provider_x509_cert_url:
        process.env.FIREBASE_AUTH_PROVIDER_X509_CERT_URL,
      client_x509_cert_url: process.env.FIREBASE_CLIENT_X509_CERT_URL,
      universe_domain: process.env.FIREBASE_UNIVERSE_DOMAIN,
    }),
  });
}

// Reusable helper so verification email logic is kept in one place
async function sendVerificationEmail(email, userId) {
  const verificationToken = await generateJWT({
    email: email,
    id: userId,
  });

  const frontendUrl = process.env.FRONTEND_URL || "http://localhost:5173";
  const verifyLink = `${frontendUrl}/verify-email/${verificationToken}`;

  await transporter.sendMail({
    from: process.env.EMAIL_USER,
    to: email,
    subject: "Email Verification",
    text: `Please verify your email by visiting: ${verifyLink}`,
    html: `
      <h1>Click the link below to verify your email</h1>
      <a href="${verifyLink}">Verify Email</a>
    `,
  });
}

// Auto-fix old accounts in MongoDB that have no username or extra spaces
async function ensureValidUsername(user) {
  if (!user.username || !user.username.trim()) {
    user.username = user.email.split("@")[0] + randomUUID();
    await user.save();
  } else if (user.username !== user.username.trim()) {
    user.username = user.username.trim();
    await user.save();
  }
}

// Reusable helper to format the user object sent to the frontend after login
function buildAuthUserResponse(user, token) {
  return {
    id: user._id,
    name: user.name,
    email: user.email,
    username: user.username,
    profilePic: user.profilePic,
    bio: user.bio || "",
    showLikedBlogs: user.showLikedBlogs,
    showSavedBlogs: user.showSavedBlogs,
    token,
  };
}

async function createUser(req, res) {
  const { name, email, password } = req.body;

  try {
    if (!name || !name.trim()) {
      return res.status(400).json({
        success: false,
        message: "Please fill in your name",
      });
    }

    if (!email || !email.trim()) {
      return res.status(400).json({
        success: false,
        message: "Please fill in your email",
      });
    }

    if (!password || password.length < 6) {
      return res.status(400).json({
        success: false,
        message: "Password must be at least 6 characters long",
      });
    }

    const cleanEmail = email.trim().toLowerCase();

    // Explicitly select hidden fields (+verify +googleAuth) so we can check them
    const alreadyExist = await User.findOne({ email: cleanEmail }).select(
      "+verify +googleAuth"
    );

    if (alreadyExist) {
      if (alreadyExist.googleAuth) {
        return res.status(400).json({
          success: false,
          message: "User already registered with Google. Please continue with Google.",
        });
      }

      if (alreadyExist.verify) {
        return res.status(400).json({
          success: false,
          message: "User already exists. Please sign in.",
        });
      }

      // User exists but never verified email — resend link
      await sendVerificationEmail(alreadyExist.email, alreadyExist._id);

      return res.status(200).json({
        success: true,
        message: "Verification email resent. Please check your inbox.",
      });
    }

    const hashPassword = await bcrypt.hash(password, 10);
    const username = cleanEmail.split("@")[0] + randomUUID();

    const newUser = await User.create({
      name: name.trim(),
      email: cleanEmail,
      password: hashPassword,
      username,
    });

    await sendVerificationEmail(newUser.email, newUser._id);

    return res.status(201).json({
      success: true,
      message: "Account created! Please check your email for verification.",
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Something went wrong while creating user",
      error: error.message,
    });
  }
}

async function verifyEmail(req, res) {
  try {
    const { verificationToken } = req.params;
    const decodedToken = await verifyJWT(verificationToken);

    if (!decodedToken) {
      return res.status(400).json({
        success: false,
        message: "Invalid or expired verification link",
      });
    }

    const user = await User.findByIdAndUpdate(
      decodedToken.id,
      { verify: true },
      { returnDocument: "after" }
    );

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User does not exist",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Email verified successfully. You can now sign in.",
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Something went wrong during email verification",
      error: error.message,
    });
  }
}

async function googleAuth(req, res) {
  try {
    const { accessToken } = req.body;

    if (!accessToken) {
      return res.status(400).json({
        success: false,
        message: "Missing Google authentication token",
      });
    }

    const response = await getAuth().verifyIdToken(accessToken);
    const { name, email, picture } = response;
    const cleanEmail = email.toLowerCase();

    // Explicitly select +googleAuth so we can distinguish Google vs password accounts
    const existingUser = await User.findOne({ email: cleanEmail }).select(
      "+googleAuth"
    );

    if (existingUser) {
      if (existingUser.googleAuth) {
        await ensureValidUsername(existingUser);

        const token = await generateJWT({
          email: existingUser.email,
          id: existingUser._id,
        });

        return res.status(200).json({
          success: true,
          message: "Logged in successfully",
          user: buildAuthUserResponse(existingUser, token),
        });
      } else {
        return res.status(400).json({
          success: false,
          message: "This email is already registered with password. Please sign in normally.",
        });
      }
    }

    // Generate a unique username for the new Google user
    const username = cleanEmail.split("@")[0] + randomUUID();

    const newUser = await User.create({
      name: name || cleanEmail.split("@")[0],
      email: cleanEmail,
      username,
      profilePic: picture || null,
      googleAuth: true,
      verify: true,
    });

    const token = await generateJWT({
      email: newUser.email,
      id: newUser._id,
    });

    return res.status(201).json({
      success: true,
      message: "Registered successfully with Google",
      user: buildAuthUserResponse(newUser, token),
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Something went wrong during Google authentication",
      error: error.message,
    });
  }
}

async function login(req, res) {
  const { email, password } = req.body;

  try {
    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Please enter both email and password",
      });
    }

    const cleanEmail = email.trim().toLowerCase();

    const existingUser = await User.findOne({ email: cleanEmail }).select(
      "+password +verify +googleAuth"
    );

    if (!existingUser) {
      return res.status(404).json({
        success: false,
        message: "User does not exist",
      });
    }

    if (existingUser.googleAuth) {
      return res.status(400).json({
        success: false,
        message: "This account uses Google Sign-In. Please continue with Google.",
      });
    }

    const isPasswordValid = await bcrypt.compare(
      password,
      existingUser.password
    );

    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        message: "Incorrect password",
      });
    }

    if (!existingUser.verify) {
      await sendVerificationEmail(existingUser.email, existingUser._id);

      return res.status(403).json({
        success: false,
        message: "Email not verified. A new verification link has been sent to your inbox.",
      });
    }

    await ensureValidUsername(existingUser);

    const token = await generateJWT({
      email: existingUser.email,
      id: existingUser._id,
    });

    return res.status(200).json({
      success: true,
      message: "User logged in successfully",
      user: buildAuthUserResponse(existingUser, token),
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Something went wrong while logging in",
      error: error.message,
    });
  }
}

async function getAllUsers(req, res) {
  try {
    const users = await User.find({}).select("-__v");

    if (users.length === 0) {
      return res.status(200).json({
        success: true,
        message: "No users found",
        users: [],
      });
    }

    return res.status(200).json({
      success: true,
      message: "Users fetched successfully",
      users,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Something went wrong while fetching users",
    });
  }
}

async function getUserById(req, res) {
  try {
    const username = req.params.username;

    // Populate blogs along with their creator so DisplayBlogs can show author name & avatar
    const user = await User.findOne({ username })
      .populate({
        path: "blog",
        populate: {
          path: "creator",
          select: "name username profilePic",
        },
      })
      .populate({
        path: "likeBlogs",
        populate: {
          path: "creator",
          select: "name username profilePic",
        },
      })
      .populate({
        path: "saveBlogs",
        populate: {
          path: "creator",
          select: "name username profilePic",
        },
      })
      .populate({
        path: "followers following",
        select: "name username profilePic",
      })
      .select("-password -verify -__v -email -googleAuth");

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "User fetched successfully",
      user,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Something went wrong while fetching user",
    });
  }
}

async function updateUser(req, res) {
  try {
    const id = req.params.id;

    if (req.user.toString() !== id.toString()) {
      return res.status(403).json({
        success: false,
        message: "You are not authorized to update this profile",
      });
    }

    const name = req.body.name?.trim();
    const username = req.body.username?.trim();
    const bio = req.body.bio ?? "";
    const image = req.file;

    if (!name || !username) {
      return res.status(400).json({
        success: false,
        message: "Name and username are required",
      });
    }

    const user = await User.findById(id);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    // Check username availability before uploading/deleting images
    if (user.username !== username) {
      const existingUsername = await User.findOne({ username });
      if (existingUsername) {
        return res.status(400).json({
          success: false,
          message: "Username is already taken",
        });
      }
    }

    if (image) {
      if (user.profilePicId) {
        await deleteFromCloudinary(user.profilePicId);
      }

      const { secure_url, public_id } = await uploadImage(
        `data:${image.mimetype};base64,${image.buffer.toString("base64")}`
      );

      user.profilePic = secure_url;
      user.profilePicId = public_id;
    } else if (!req.body.profilePic) {
      // User explicitly removed their profile picture
      if (user.profilePicId) {
        await deleteFromCloudinary(user.profilePicId);
      }

      user.profilePic = null;
      user.profilePicId = null;
    }

    user.username = username;
    user.bio = bio;
    user.name = name;

    await user.save();

    return res.status(200).json({
      success: true,
      message: "Profile updated successfully",
      user: {
        name: user.name,
        username: user.username,
        profilePic: user.profilePic,
        bio: user.bio,
      },
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Something went wrong while updating user",
      error: error.message,
    });
  }
}

async function deleteUser(req, res) {
  try {
    const id = req.params.id;

    if (req.user.toString() !== id.toString()) {
      return res.status(403).json({
        success: false,
        message: "You are not authorized to delete this account",
      });
    }

    const user = await User.findByIdAndDelete(id);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "User deleted successfully",
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Something went wrong while deleting user",
    });
  }
}

async function followUser(req, res) {
  try {
    const targetUserId = req.params.id;
    const followerId = req.user;

    if (targetUserId.toString() === followerId.toString()) {
      return res.status(400).json({
        success: false,
        message: "You cannot follow yourself",
      });
    }

    const targetUser = await User.findById(targetUserId);
    if (!targetUser) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    const alreadyFollowing = targetUser.followers.some(
      (id) => id.toString() === followerId.toString()
    );

    if (!alreadyFollowing) {
      await User.findByIdAndUpdate(targetUserId, {
        $addToSet: { followers: followerId },
      });
      await User.findByIdAndUpdate(followerId, {
        $addToSet: { following: targetUserId },
      });

      return res.status(200).json({
        isFollowed: true,
        success: true,
        message: "User followed successfully",
      });
    } else {
      await User.findByIdAndUpdate(targetUserId, {
        $pull: { followers: followerId },
      });
      await User.findByIdAndUpdate(followerId, {
        $pull: { following: targetUserId },
      });

      return res.status(200).json({
        isFollowed: false,
        success: true,
        message: "User unfollowed successfully",
      });
    }
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
}

async function changeLikedSavedBlog(req, res) {
  try {
    const userId = req.user;
    const { showSavedBlogs, showLikedBlogs } = req.body;

    const updatedUser = await User.findByIdAndUpdate(
      userId,
      { showSavedBlogs, showLikedBlogs },
      { returnDocument: "after" }
    );

    if (!updatedUser) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Visibility updated successfully",
      showSavedBlogs: updatedUser.showSavedBlogs,
      showLikedBlogs: updatedUser.showLikedBlogs,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
}

module.exports = {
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
};