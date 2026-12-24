const Blog = require("../models/blogSchema");
const Comment = require("../models/commentSchema");
const User = require("../models/userSchema");
const ShortUniqueId = require("short-unique-id");
const { uploadImage, deleteFromCloudinary } = require("../utils/uploadImages");

// Helper function to safely parse JSON strings coming from FormData
function safeJsonParse(value, fallback) {
  if (!value) return fallback;
  try {
    return JSON.parse(value);
  } catch (error) {
    return fallback;
  }
}

// Helper function to convert a Multer file buffer into a Base64 Data URI
function bufferToDataUri(file) {
  const mimeType = file.mimetype || "image/jpeg";
  const base64String = file.buffer.toString("base64");
  return `data:${mimeType};base64,${base64String}`;
}

async function getBlog(req, res) {
  try {
    const blogId = req.params.blogId;

    const blog = await Blog.findOne({ blogId: blogId })
      .populate({
        path: "comments",
        populate: {
          path: "user",
          select: "name email username profilePic",
        },
      })
      .populate({
        path: "creator",
        select: "name email followers following username profilePic",
      })
      .lean();

    if (!blog) {
      return res.status(404).json({
        success: false,
        message: "Blog not found",
      });
    }

    // Recursively populate all nested replies inside comments
    async function populateReplies(commentsArray) {
      if (!commentsArray || commentsArray.length === 0) {
        return commentsArray;
      }

      for (let i = 0; i < commentsArray.length; i++) {
        const currentComment = commentsArray[i];

        if (currentComment.replies && currentComment.replies.length > 0) {
          const fetchedReplies = await Comment.find({
            _id: { $in: currentComment.replies },
          })
            .populate({
              path: "user",
              select: "name email username profilePic",
            })
            .lean();

          currentComment.replies = await populateReplies(fetchedReplies);
        }
      }

      return commentsArray;
    }

    blog.comments = await populateReplies(blog.comments);

    return res.status(200).json({
      success: true,
      message: "Blog fetched successfully",
      getBlog: blog,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
}

async function getBlogs(req, res) {
  try {
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 4;
    const skip = (page - 1) * limit;

    const totalBlogs = await Blog.countDocuments({ draft: false });
    const totalPages = Math.ceil(totalBlogs / limit);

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
      totalPages,
      currentPage: page,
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
    const creator = req.user;
    const { title, description } = req.body;
    const draft = req.body.draft === "true" || req.body.draft === true;
    const { image, images } = req.files || {};

    const content = safeJsonParse(req.body.content, null);
    const tags = safeJsonParse(req.body.tags, []);

    if (!title || !title.trim()) {
      return res.status(400).json({
        success: false,
        message: "Please fill the title",
      });
    }

    if (!description || !description.trim()) {
      return res.status(400).json({
        success: false,
        message: "Please fill the description",
      });
    }

    if (!image || image.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Please upload a cover image",
      });
    }

    if (!content || !content.blocks || content.blocks.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Please write the blog content",
      });
    }

    if (!tags || tags.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Please add at least one tag",
      });
    }

    // Create a clean URL-safe slug (removes ?, #, /, etc.)
    const { randomUUID } = new ShortUniqueId({ length: 10 });
    const cleanSlug = title
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, "")
      .split(/\s+/)
      .filter(Boolean)
      .join("-");

    const blogId = cleanSlug ? `${cleanSlug}-${randomUUID()}` : randomUUID();

    // Upload inline Editor.js images to Cloudinary
    let imageIdx = 0;
    for (let i = 0; i < content.blocks.length; i++) {
      const block = content.blocks[i];
      if (block.type === "image" && images && images[imageIdx]) {
        const { secure_url, public_id } = await uploadImage(
          bufferToDataUri(images[imageIdx])
        );

        imageIdx++;

        block.data.file = {
          url: secure_url,
          imageId: public_id,
        };
      }
    }

    // Upload cover image to Cloudinary
    const { secure_url, public_id } = await uploadImage(
      bufferToDataUri(image[0])
    );

    const blog = await Blog.create({
      title: title.trim(),
      description: description.trim(),
      draft,
      tags,
      content,
      creator,
      image: secure_url,
      imageId: public_id,
      blogId,
    });

    await User.findByIdAndUpdate(creator, {
      $push: { blog: blog._id },
    });

    if (blog.draft) {
      return res.status(200).json({
        success: true,
        message: "Blog saved as draft. You can publish it from your profile page.",
        blog,
      });
    }

    return res.status(201).json({
      success: true,
      message: "Blog created successfully",
      blog,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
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

    const content = safeJsonParse(req.body.content, null);
    const tags = safeJsonParse(req.body.tags, null);
    const existingImages = safeJsonParse(req.body.existingImages, []);

    const blog = await Blog.findOne({ blogId: blogId });

    if (!blog) {
      return res.status(404).json({
        success: false,
        message: "Blog not found",
      });
    }

    if (creator.toString() !== blog.creator.toString()) {
      return res.status(403).json({
        success: false,
        message: "You are not authorized to edit this blog",
      });
    }

    // Find inline images that were removed by the user and delete them from Cloudinary
    const imagesToDelete = (blog.content?.blocks || [])
      .filter((block) => block.type === "image" && block.data?.file?.url)
      .filter(
        (block) =>
          !existingImages.find((img) => img.url === block.data.file.url)
      )
      .map((block) => block.data.file.imageId)
      .filter(Boolean);

    if (imagesToDelete.length > 0) {
      await Promise.all(
        imagesToDelete.map((publicId) => deleteFromCloudinary(publicId))
      );
    }

    // Upload any newly added inline images
    if (images && content && content.blocks) {
      let imageIdx = 0;
      for (let i = 0; i < content.blocks.length; i++) {
        const block = content.blocks[i];
        if (
          block.type === "image" &&
          block.data?.file?.image &&
          images[imageIdx]
        ) {
          const { secure_url, public_id } = await uploadImage(
            bufferToDataUri(images[imageIdx])
          );

          imageIdx++;

          block.data.file = {
            url: secure_url,
            imageId: public_id,
          };
        }
      }
    }

    // Replace cover image if a new one was uploaded
    if (image && image.length > 0) {
      if (blog.imageId) {
        await deleteFromCloudinary(blog.imageId);
      }

      const { secure_url, public_id } = await uploadImage(
        bufferToDataUri(image[0])
      );

      blog.image = secure_url;
      blog.imageId = public_id;
    }

    if (title && title.trim()) {
      blog.title = title.trim();
    }
    if (description && description.trim()) {
      blog.description = description.trim();
    }
    if (draft !== undefined) {
      blog.draft = draft === "true" || draft === true;
    }
    if (content) {
      blog.content = content;
    }
    if (tags) {
      blog.tags = tags;
    }

    await blog.save();

    if (blog.draft) {
      return res.status(200).json({
        success: true,
        message: "Blog saved as draft. You can publish it from your profile page.",
        blog,
      });
    }

    return res.status(200).json({
      success: true,
      message: "Blog updated successfully",
      blog,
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

    const blog = await Blog.findById(blogId);

    if (!blog) {
      return res.status(404).json({
        success: false,
        message: "Blog does not exist",
      });
    }

    if (creator.toString() !== blog.creator.toString()) {
      return res.status(403).json({
        success: false,
        message: "You are not authorized to delete this blog",
      });
    }

    // Delete cover image from Cloudinary
    if (blog.imageId) {
      await deleteFromCloudinary(blog.imageId);
    }

    // Delete any inline content images from Cloudinary
    const inlineImageIds = (blog.content?.blocks || [])
      .filter((block) => block.type === "image" && block.data?.file?.imageId)
      .map((block) => block.data.file.imageId);

    if (inlineImageIds.length > 0) {
      await Promise.all(
        inlineImageIds.map((publicId) => deleteFromCloudinary(publicId))
      );
    }

    // Delete all comments associated with this blog
    await Comment.deleteMany({ blog: blogId });

    // Delete the blog and remove its reference from the creator's profile
    await Blog.findByIdAndDelete(blogId);
    await User.findByIdAndUpdate(creator, {
      $pull: { blog: blogId },
    });

    return res.status(200).json({
      success: true,
      message: "Blog deleted successfully",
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
    const userId = req.user;

    const blog = await Blog.findById(blogId);
    if (!blog) {
      return res.status(404).json({
        success: false,
        message: "Blog does not exist",
      });
    }

    const alreadyLiked = blog.likes.some(
      (id) => id.toString() === userId.toString()
    );

    if (!alreadyLiked) {
      await Blog.findByIdAndUpdate(blogId, {
        $addToSet: { likes: userId },
      });
      await User.findByIdAndUpdate(userId, {
        $addToSet: { likeBlogs: blogId },
      });

      return res.status(200).json({
        isLiked: true,
        success: true,
        message: "Blog liked successfully",
      });
    } else {
      await Blog.findByIdAndUpdate(blogId, {
        $pull: { likes: userId },
      });
      await User.findByIdAndUpdate(userId, {
        $pull: { likeBlogs: blogId },
      });

      return res.status(200).json({
        isLiked: false,
        success: true,
        message: "Blog unliked successfully",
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
    const userId = req.user;

    const blog = await Blog.findById(blogId);
    if (!blog) {
      return res.status(404).json({
        success: false,
        message: "Blog does not exist",
      });
    }

    const alreadySaved = blog.totalSaves.some(
      (id) => id.toString() === userId.toString()
    );

    if (!alreadySaved) {
      await Blog.findByIdAndUpdate(blogId, {
        $addToSet: { totalSaves: userId },
      });
      await User.findByIdAndUpdate(userId, {
        $addToSet: { saveBlogs: blogId },
      });

      return res.status(200).json({
        isSaved: true,
        success: true,
        message: "Blog saved successfully",
      });
    } else {
      await Blog.findByIdAndUpdate(blogId, {
        $pull: { totalSaves: userId },
      });
      await User.findByIdAndUpdate(userId, {
        $pull: { saveBlogs: blogId },
      });

      return res.status(200).json({
        isSaved: false,
        success: true,
        message: "Blog unsaved successfully",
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