const Blog = require("../models/blogSchema");
const fs = require("fs");
// const uniqid = require("uniqid");
const ShortUniqueId = require("short-unique-id");
const Comment = require("../models/commentSchema");
const User = require("../models/userSchema");
const { generateJWT, verifyJWT, decodeJWT } = require("../utils/generateToken");
const { uploadImage, deleteFromCloudinary } = require("../utils/uploadImages");

async function getBlog(req, res) {
  try {
    const blogId = req.params.blogId;

    const getBlog = await Blog.findOne({ blogId: blogId })
      .populate({
        path: "comments",
        populate: {
          path: "user",
          select: "name email",
        },
      })
      .populate({
        path: "creator",
        select: "name email followers following username profilePic", // UPDATED: Added profilePic for author avatar
      })
      .lean(); // Converts to a plain JS object so we can mutate it freely

    if (!getBlog) {
      return res.status(404).json({
        message: "BLOG NOT FOUND",
      });
    }

    // Recursive function to deeply populate all nested replies
    async function populateReplies(commentsArray) {
      if (!commentsArray || commentsArray.length === 0) return commentsArray;

      for (let i = 0; i < commentsArray.length; i++) {
        let currentComment = commentsArray[i];

        // If this comment has replies (array of ObjectIds)
        if (currentComment.replies && currentComment.replies.length > 0) {
          // 1. Fetch the full comment documents for these ObjectIds
          const fetchedReplies = await Comment.find({
            _id: { $in: currentComment.replies },
          })
            .populate({
              path: "user",
              select: "name email",
            })
            .lean();

          // 2. Recursively populate the replies of these newly fetched replies
          currentComment.replies = await populateReplies(fetchedReplies);
        }
      }
      return commentsArray;
    }

    // Trigger the recursive function on the top-level comments
    getBlog.comments = await populateReplies(getBlog.comments);

    return res.status(200).json({
      message: "Blog fetched successfully",
      getBlog,
    });
  } catch (error) {
    return res.status(500).json({
      message: error.message,
    });
  }
}

async function getBlogs(req, res) {
  try {
    const page = parseInt(req.query.page) || 1;       // UPDATED: default page 1
    const limit = parseInt(req.query.limit) || 4;     // UPDATED: default 4 blogs per page
    const skip = (page - 1) * limit;

    const totalBlogs = await Blog.countDocuments({ draft: false });
    const totalPages = Math.ceil(totalBlogs / limit); // ADDED: required for numbered page buttons

    const blogs = await Blog.find({ draft: false })
      .populate({
        path: "creator",
        select: "name email username profilePic",
      })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    return res.status(200).json({
      success: true,
      message: "Blogs fetched successfully",
      blogs,
      hasMore: skip + blogs.length < totalBlogs,
      totalPages,        // ADDED
      currentPage: page, // ADDED
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
}
async function createBlog(req, res) {
  try {
    // req.user our custom method which we have make in auth.js for verifying user
    const creator = req.user;

    const { title, description } = req.body;
    // UPDATED: Explicitly convert FormData string ("true"/"false") to boolean
    const draft = req.body.draft === "true" || req.body.draft === true;
    // UPDATED: Fallback to {} so destructuring doesn't crash when no files are uploaded
    const { image, images } = req.files || {};

    console.log(image);

    // UPDATED: Guard JSON.parse so missing fields return 400 instead of crashing with 500
    const content = req.body.content ? JSON.parse(req.body.content) : null;
    const tags = req.body.tags ? JSON.parse(req.body.tags) : [];

    if (!title) {
      return res.status(400).json({ message: "please fill the title" });
    }

    if (!description) {
      return res.status(400).json({ message: "please fill the description" });
    }

    // UPDATED: Check array length as well
    if (!image || image.length === 0) {
      return res.status(400).json({ message: "please upload the image" });
    }

    // UPDATED: Check that content has at least one block
    if (!content || !content.blocks || content.blocks.length === 0) {
      return res.status(400).json({ message: "Please write the Content" });
    }

    // UPDATED: Check tags.length === 0 since [] is truthy in JavaScript
    if (!tags || tags.length === 0) {
      return res.status(400).json({ message: "Please add the tags" });
    }

    const { randomUUID } = new ShortUniqueId({ length: 10 });

    // UPDATED: Trim and collapse extra spaces for a cleaner URL slug
    const blogId =
      title.trim().toLowerCase().split(/\s+/).join("-") + "-" + randomUUID();
    console.log(blogId); //creating route for a particular blog in frontend

    let imageIdx = 0;
    for (let i = 0; i < content.blocks.length; i++) {
      let block = content.blocks[i];
      // UPDATED: Guard images[imageIdx] before accessing .buffer
      if (block.type == "image" && images && images[imageIdx]) {
        const { secure_url, public_id } = await uploadImage(
          `data:image/jpeg;base64,${images[imageIdx].buffer.toString("base64")}`,
        );

        console.log(secure_url, public_id);
        imageIdx++;

        block.data.file = {
          url: secure_url,
          imageId: public_id,
        };
      }
    }

    const cloudInfo = await uploadImage(
      `data:image/jpeg;base64,${image[0].buffer.toString("base64")}`,
    );

    const { secure_url, public_id } = cloudInfo;
    // fs.unlinkSync(image.path);

    const blog = await Blog.create({
      title,
      description,
      draft,
      tags,
      content,
      creator,
      image: secure_url,
      imageId: public_id,
      blogId: blogId,
    });

    await User.findByIdAndUpdate(
      creator,
      { $push: { blog: blog._id } },
      { new: true },
    );

    if (blog.draft) {
      return res.status(200).json({
        success: true,
        // UPDATED: Fixed typo "public" -> "publish" and included blog object
        message: "Blog saved as draft. You can publish it from profile page",
        blog,
      });
    }

    return res.status(200).json({
      message: "blog created succefully",
      blog,
    });
  } catch (error) {
    return res.status(500).json({
      message: error.message,
    });
  }
}

async function updateBlog(req, res) {
  try {
    const creator = req.user;
    const blogId = req.params.id;

    const { title, description, draft } = req.body;

    const { image, images } = req.files || {};

    const content = req.body.content ? JSON.parse(req.body.content) : null;
    // UPDATED: Guard JSON.parse for tags
    const tags = req.body.tags ? JSON.parse(req.body.tags) : null;

    const existingImages = req.body.existingImages
      ? JSON.parse(req.body.existingImages)
      : [];

    const blog = await Blog.findOne({ blogId: blogId });

    if (!blog) {
      return res.status(404).json({
        success: false,
        message: "Blog not found",
      });
    }

    if (creator.toString() != blog.creator.toString()) {
      return res.status(403).json({
        success: false,
        message: "You are not authorized for this..",
      });
    }

    // UPDATED: Added optional chaining and filtered out undefined imageIds
    const imagesToDelete = (blog.content?.blocks || [])
      .filter((it) => it.type == "image" && it.data?.file?.url)
      .filter(
        (it) => !existingImages.find(({ url }) => url == it.data.file.url),
      )
      .map((it) => it.data.file.imageId)
      .filter(Boolean);

    console.log(imagesToDelete);

    /*  Promise.all() is a built-in JavaScript method that takes an array of promises and executes them concurrently (at the exact same time) rather than waiting for each one to finish before starting the next. */
    if (imagesToDelete.length > 0) {
      await Promise.all(
        imagesToDelete.map((public_id) => deleteFromCloudinary(public_id)),
      );
    }

    if (images && content && content.blocks) {
      let imageIdx = 0;
      for (let i = 0; i < content.blocks.length; i++) {
        let block = content.blocks[i];
        // UPDATED: Added optional chaining and bounds check on images[imageIdx]
        if (block.type == "image" && block.data?.file?.image && images[imageIdx]) {
          const { secure_url, public_id } = await uploadImage(
            `data:image/jpeg;base64,${images[imageIdx].buffer.toString("base64")}`,
          );

          console.log(secure_url, public_id);
          imageIdx++;

          block.data.file = {
            url: secure_url,
            imageId: public_id,
          };
        }
      }
    }

    // UPDATED: Check image.length > 0 and guard blog.imageId before deleting
    if (image && image.length > 0) {
      if (blog.imageId) {
        await deleteFromCloudinary(blog.imageId);
      }
      const { secure_url, public_id } = await uploadImage(
        `data:image/jpeg;base64,${image[0].buffer.toString("base64")}`,
      );
      blog.image = secure_url;
      blog.imageId = public_id;
    }

    blog.title = title || blog.title;
    blog.description = description || blog.description;
    // UPDATED: Properly handle toggling draft between true and false
    if (draft !== undefined) {
      blog.draft = draft === "true" || draft === true;
    }
    blog.content = content || blog.content;
    blog.tags = tags || blog.tags;

    await blog.save();

    if (blog.draft) {
      return res.status(200).json({
        success: true,
        // UPDATED: Fixed typo "public" -> "publish" and included blog object
        message: "Blog saved as draft. You can publish it from profile page",
        blog: blog,
      });
    }

    return res.status(200).json({
      success: true,
      message: "blog updated successfully",
      blog: blog,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
}

async function deleteBlog(req, res) {
  try {
    const blogId = req.params.id;
    const creator = req.user;

    // UPDATED: Pass blogId directly to findById instead of { _id: blogId }
    const blog = await Blog.findById(blogId);

    if (!blog) {
      return res.status(400).json({
        success: false,
        message: "Blog does not exist",
      });
    }
    console.log(creator, blog.creator);
    // UPDATED: Safe string comparison for ObjectIds
    if (creator.toString() !== blog.creator.toString()) {
      return res.status(400).json({
        success: false,
        message: "You are not authorized for this..",
      });
    }

    await deleteFromCloudinary(blog.imageId);

    // UPDATED: Pass blogId directly to findByIdAndDelete
    await Blog.findByIdAndDelete(blogId);
    await User.findByIdAndUpdate(
      creator,
      { $pull: { blog: blogId } },
      { new: true },
    );

    return res.status(200).json({
      success: true,
      message: "blog deleted successfully",
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
}

async function likeBlog(req, res) {
  try {
    const blogId = req.params.id;
    const user = req.user;

    // UPDATED: Pass blogId directly to findById
    const blog = await Blog.findById(blogId);
    if (!blog) {
      return res.status(400).json({
        success: false,
        message: "Blog does not exist",
      });
    }

    if (!blog.likes.includes(user)) {
      await Blog.findByIdAndUpdate(
        blogId,
        { $push: { likes: user } },
        { new: true },
      );

      await User.findByIdAndUpdate(
        user,
        { $push: { likeBlogs: blogId } },
        { new: true },
      );

      return res.status(200).json({
        isLiked: true,
        success: true,
        message: "blog liked successfully",
      });
    } else {
      await Blog.findByIdAndUpdate(
        blogId,
        { $pull: { likes: user } },
        { new: true },
      );

      await User.findByIdAndUpdate(
        user,
        { $pull: { likeBlogs: blogId } },
        { new: true },
      );

      return res.status(200).json({
        isLiked: false,
        success: true,
        message: "blog disliked successfully",
      });
    }
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
}

async function saveBlog(req, res) {
  try {
    const blogId = req.params.id;
    const user = req.user;

    // UPDATED: Pass blogId directly to findById
    const blog = await Blog.findById(blogId);
    if (!blog) {
      return res.status(400).json({
        success: false,
        message: "Blog does not exist",
      });
    }

    if (!blog.totalSaves.includes(user)) {
      // Changed $set to $push
      await Blog.findByIdAndUpdate(
        blogId,
        { $push: { totalSaves: user } },
        { new: true },
      );

      await User.findByIdAndUpdate(
        user,
        { $push: { saveBlogs: blogId } },
        { new: true },
      );

      return res.status(200).json({
        isSaved: true,
        success: true,
        message: "blog saved successfully",
      });
    } else {
      // Changed likes to totalSaves/saveBlogs, and $unset to $pull
      await Blog.findByIdAndUpdate(
        blogId,
        { $pull: { totalSaves: user } },
        { new: true },
      );

      await User.findByIdAndUpdate(
        user,
        { $pull: { saveBlogs: blogId } },
        { new: true },
      );

      return res.status(200).json({
        isSaved: false,
        success: true,
        message: "blog unsaved successfully",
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
  getBlog,
  getBlogs,
  createBlog,
  updateBlog,
  deleteBlog,
  likeBlog,
  saveBlog,
};