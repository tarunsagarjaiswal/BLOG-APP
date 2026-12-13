const User = require("../models/userSchema");
const bcrypt = require("bcrypt");
const { generateJWT, verifyJWT } = require("../utils/generateToken");
const transporter = require("../utils/transporter");
const ShortUniqueId = require("short-unique-id");
const { randomUUID } = new ShortUniqueId({ length: 10 });

const { initializeApp, cert } = require("firebase-admin/app");
const { getAuth } = require("firebase-admin/auth");
const { deleteFromCloudinary, uploadImage } = require("../utils/uploadImages");

initializeApp({
  credential: cert({
    type: process.env.FIREBASE_TYPE,
    project_id: process.env.FIREBASE_PROJECT_ID,
    private_key_id: process.env.FIREBASE_PRIVATE_KEY_ID,
    private_key: process.env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, "\n"),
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

async function createUser(req, res) {
  const { name, email, password } = req.body;

  try {
    if (!name) {
      return res.status(400).json({
        success: false,
        message: "please fill the name",
      });
    }

    if (!email) {
      return res.status(400).json({
        success: false,
        message: "please fill the email",
      });
    }

    if (!password) {
      return res.status(400).json({
        success: false,
        message: "please fill the password",
      });
    }

    let alreadyExist = await User.findOne({ email });

    if (alreadyExist) {
      if (alreadyExist.googleAuth) {
        return res.status(404).json({
          success: true,
          message: "User alreaady registered with google.",
        });
      }

      if (alreadyExist.verify) {
        return res
          .status(200)
          .json({ success: false, message: "user already exist" });
      } else {
        let verificationToken = await generateJWT({
          email: alreadyExist.email,
          id: alreadyExist._id,
        });

        const sendingEmail = await transporter.sendMail({
          from: "robertcarlos6914@gmail.com",
          to: alreadyExist.email,
          subject: "Email Verificaton!",
          text: "Please verfiy your email",
          html: `<h1>Click on the link to verify your email</h1>
            <a href="http://localhost:5173/verify-email/${verificationToken}">Verify Email</a>`,
        });

        return res.status(200).json({
          success: true,
          message: "please, Check email for verification",
        });
      }
    }

    const hashPassword = await bcrypt.hash(password, 10);
    const username = email.split("@")[0] + randomUUID();

    const newUser = await User.create({
      name: name,
      email: email,
      password: hashPassword,
      username,
    });

    let verificationToken = await generateJWT({
      email: newUser.email,
      id: newUser._id,
    });

    const sendingEmail = await transporter.sendMail({
      from: "robertcarlos6914@gmail.com",
      to: email,
      subject: "Email Verificaton!",
      text: "Please verfiy your email",
      html: `<h1>Click on the link to verify your email</h1>
            <a href="http://localhost:5173/verify-email/${verificationToken}">Verify Email</a>`,
    });

    return res.status(200).json({
      success: true,
      message: "please, Check email for verification",
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "SOMETHING WENT WROMG WHILE CREATING USER!!!",
      error: error.message,
    });
  }
}

async function verifyEmail(req, res) {
  try {
    const { verificationToken } = req.params;
    const decodedToken = await verifyJWT(verificationToken);

    if (!decodedToken) {
      return res.status(404).json({
        success: false,
        message: "Invalid Token or Email",
      });
    }

    const { id } = decodedToken;
    const user = await User.findByIdAndUpdate(
      id,
      { verify: true },
      { new: true },
    );

    if (!user) {
      return res
        .status(400)
        .json({ success: false, message: "user not exist" });
    }

    return res.status(200).json({
      success: true,
      message: "Email verified successfully",
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Something went wrong!!",
      error: error.message,
    });
  }
}

async function googleAuth(req, res) {
  try {
    const { accessToken } = req.body;

    const response = await getAuth().verifyIdToken(accessToken);

    const { name, email } = response;

    let user = await User.findOne({ email });

    //already registered
    if (user) {
      if (user.googleAuth) {
        let token = await generateJWT({
          email: user.email,
          id: user._id,
        });

        return res.status(200).json({
          success: true,
          message: "logged in successfully",
          user: {
            id: user._id,
            name: user.name,
            email: user.email,
            token,
          },
        });
      } else {
        return res.status(404).json({
          success: true,
          message: "User alreaady registered without google.",
        });
      }
    }

    let newUser = await User.create({
      name,
      email,
      googleAuth: true,
      verify: true,
    });

    let token = await generateJWT({
      email: newUser.email,
      id: newUser._id,
    });

    return res.status(200).json({
      success: true,
      message: "Registered successfully",
      user: {
        id: newUser._id,
        name: newUser.name,
        email: newUser.email,
        token,
      },
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "SOMETHING WENT WROMG WHILE CREATING USER!!!",
      error: error.message,
    });
  }
}

async function login(req, res) {
  const { email, password } = req.body;

  try {
    let alreadyExist = await User.findOne({ email }).select(
      "+password +verify +googleAuth +bio",
    );

    if (alreadyExist == null) {
      return res
        .status(400)
        .json({ success: false, message: "user not exist" });
    }

    if (alreadyExist.googleAuth) {
      return res.status(404).json({
        success: true,
        message: "User alreaady registered with google.",
      });
    }
    const checkPassword = await bcrypt.compare(password, alreadyExist.password);
    if (checkPassword == false) {
      return res.status(400).json({
        success: false,
        message: "Incorrecrt Password",
      });
    }

    if (!alreadyExist.verify) {
      let verificationToken = await generateJWT({
        email: alreadyExist.email,
        id: alreadyExist._id,
      });

      const sendingEmail = await transporter.sendMail({
        from: "robertcarlos6914@gmail.com",
        to: alreadyExist.email,
        subject: "Email Verificaton!",
        text: "Please verfiy your email",
        html: `<h1>Click on the link to verify your email</h1>
            <a href="http://localhost:5173/verify-email/${verificationToken}">Verify Email</a>`,
      });

      return res
        .status(200)
        .json({ success: false, message: "Check your mail for verification" });
    }

    let token = await generateJWT({
      email: alreadyExist.email,
      id: alreadyExist._id,
    });

    console.log(alreadyExist.bio);
    return res.status(200).json({
      success: true,
      message: "user logged in successfully",
      user: {
        id: alreadyExist._id,
        name: alreadyExist.name,
        email: alreadyExist.email,
        profilePic: alreadyExist.profilePic,
        token,
        username: alreadyExist.username,
        bio: alreadyExist.bio,
      },
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "SOMETHING WENT WROMG WHILE LOGING USER!!!",
      error: error.message,
    });
  }
}

async function getAllUsers(req, res) {
  try {
    let users = await User.find({});
    if (users.length == 0)
      return res.status(200).json({
        success: false,
        message: "Please create users before fetching them",
      });

    return res.status(200).json({
      success: true,
      message: "user fetched successfully",
      users: users,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "SOMETHING WENT WROMG WHILE FETCHING USER!!!",
    });
  }
}

async function getUserById(req, res) {
  try {
    let username = req.params.username;

    let user = await User.findOne({ username })

      .populate("blog followers following likeBlogs saveBlogs")
      .populate({
        path: "followers following",
        select: "name username",
      })
      .select("-password -verify -__v -email -googleAuth"); //by using this it will give the error that is written in if(!user) bcauz in findById we are getting in form of object. so it throw different error.

    if (!user) {
      return res.status(200).json({
        success: false,
        message: "Please create users before fetching them",
      });
    }

    console.log(user._id); //out => new ObjectId('6a7b0b18734d4481545d515b')
    console.log(user.id); //out => 6a7b0b18734d4481545d515b

    return res.status(200).json({
      success: true,
      message: "user fetched successfully",
      user: user,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "SOMETHING WENT WROMG WHILE FETCHING USER!!!",
    });
  }
}

async function updateUser(req, res) {
  try {
    const id = req.params.id;

    if (req.user && req.user.toString() !== id) {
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

    // Validate username BEFORE touching Cloudinary
    if (user.username !== username) {
      const findUser = await User.findOne({ username });
      if (findUser) {
        return res.status(400).json({
          success: false,
          message: "Username already taken",
        });
      }
    }

    if (image) {
      if (user.profilePicId) {
        await deleteFromCloudinary(user.profilePicId);
      }

      const { secure_url, public_id } = await uploadImage(
        `data:${image.mimetype};base64,${image.buffer.toString("base64")}`,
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
      message: "User updated successfully",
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

    let user = await User.findByIdAndDelete({ _id: id });
    if (!user) {
      return res.status(400).json({
        status: false,
        message: "user not found",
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
    const id = req.params.id;
    const followerId = req.user;

    let user = await User.findById(id);

    if (!user) {
      return res.status(400).json({
        success: false,
        message: "User not found",
      });
    }

    if (!user.followers.includes(followerId)) {
      await User.findByIdAndUpdate(
        id,
        { $push: { followers: followerId } },
        { new: true },
      );

      await User.findByIdAndUpdate(
        followerId,
        { $push: { following: id } },
        { new: true },
      );

      return res.status(200).json({
        isFollowed: true,
        success: true,
        message: "User followed successfully",
      });
    } else {
      await User.findByIdAndUpdate(
        id,
        { $pull: { followers: followerId } },
        { new: true },
      );

      await User.findByIdAndUpdate(
        followerId,
        { $pull: { following: id } },
        { new: true },
      );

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
};
