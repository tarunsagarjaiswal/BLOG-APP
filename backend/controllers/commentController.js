const Blog = require("../models/blogSchema");
const Comment = require("../models/commentSchema");

// Escapes special regex characters so queries like "C++" or "React (v19)" don't crash MongoDB
function escapeRegex(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

async function commentBlog(req, res) {
  try {
    const blogId = req.params.id;
    const creator = req.user;
    const { comment } = req.body;

    if (!comment || comment.trim().length === 0) {
      return res.status(400).json({
        success: false,
        message: "Please write a comment before posting",
      });
    }

    const blog = await Blog.findById(blogId);
    if (!blog) {
      return res.status(404).json({
        success: false,
        message: "Blog does not exist",
      });
    }

    const newComment = await Comment.create({
      comment: comment.trim(),
      blog: blogId,
      user: creator,
    });

    await newComment.populate({
      path: "user",
      select: "name email username profilePic",
    });

    await Blog.findByIdAndUpdate(blogId, {
      $push: { comments: newComment._id },
    });

    return res.status(201).json({
      success: true,
      message: "Comment added successfully",
      newComment,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
}

async function deleteComment(req, res) {
  try {
    const commentId = req.params.id;
    const userId = req.user;

    const comment = await Comment.findById(commentId).populate({
      path: "blog",
      select: "creator",
    });

    if (!comment) {
      return res.status(404).json({
        success: false,
        message: "Comment does not exist",
      });
    }

    const isCommentAuthor =
      comment.user && comment.user.toString() === userId.toString();
    const isBlogAuthor =
      comment.blog &&
      comment.blog.creator &&
      comment.blog.creator.toString() === userId.toString();

    if (!isCommentAuthor && !isBlogAuthor) {
      return res.status(403).json({
        success: false,
        message: "You are not authorized to delete this comment",
      });
    }

    // Remove reference from either parent comment or blog
    if (comment.parentComment) {
      await Comment.findByIdAndUpdate(comment.parentComment, {
        $pull: { replies: commentId },
      });
    } else if (comment.blog) {
      await Blog.findByIdAndUpdate(comment.blog._id, {
        $pull: { comments: commentId },
      });
    }

    // Recursively delete this comment and all nested replies underneath it
    async function deleteCommentAndReplies(id) {
      const currentComment = await Comment.findById(id);
      if (!currentComment) return;

      if (currentComment.replies && currentComment.replies.length > 0) {
        const deletePromises = currentComment.replies.map((replyId) =>
          deleteCommentAndReplies(replyId)
        );
        await Promise.all(deletePromises);
      }

      await currentComment.deleteOne();
    }

    await deleteCommentAndReplies(commentId);

    return res.status(200).json({
      success: true,
      message: "Comment deleted successfully",
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message || "Internal server error",
    });
  }
}

async function editComment(req, res) {
  try {
    const commentId = req.params.id;
    const creator = req.user;
    const { updatedCommentContent } = req.body;

    const comment = await Comment.findById(commentId);
    if (!comment) {
      return res.status(404).json({
        success: false,
        message: "Comment not found",
      });
    }

    if (comment.user.toString() !== creator.toString()) {
      return res.status(403).json({
        success: false,
        message: "You are not authorized to edit this comment",
      });
    }

    if (!updatedCommentContent || updatedCommentContent.trim().length === 0) {
      return res.status(400).json({
        success: false,
        message: "Comment cannot be empty",
      });
    }

    const updatedComment = await Comment.findByIdAndUpdate(
      commentId,
      { comment: updatedCommentContent.trim() },
      { returnDocument: "after" }
    ).populate({
      path: "user",
      select: "name email username profilePic",
    });

    return res.status(200).json({
      success: true,
      message: "Comment edited successfully",
      updatedComment,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message || "Internal server error",
    });
  }
}

async function likeComment(req, res) {
  try {
    const commentId = req.params.id;
    const creator = req.user;

    const comment = await Comment.findById(commentId);
    if (!comment) {
      return res.status(404).json({
        success: false,
        message: "Comment does not exist",
      });
    }

    const alreadyLiked = comment.likes.some(
      (id) => id.toString() === creator.toString()
    );

    if (!alreadyLiked) {
      const updatedComment = await Comment.findByIdAndUpdate(
        commentId,
        { $addToSet: { likes: creator } },
        { returnDocument: "after" }
      );

      return res.status(200).json({
        success: true,
        message: "Comment liked successfully",
        comment: updatedComment,
      });
    } else {
      const updatedComment = await Comment.findByIdAndUpdate(
        commentId,
        { $pull: { likes: creator } },
        { returnDocument: "after" }
      );

      return res.status(200).json({
        success: true,
        message: "Comment unliked successfully",
        comment: updatedComment,
      });
    }
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
}

async function addNestedComment(req, res) {
  try {
    const userId = req.user;
    const { id: blogId, parentCommentId } = req.params;
    const { reply } = req.body;

    if (!reply || reply.trim().length === 0) {
      return res.status(400).json({
        success: false,
        message: "Please write a reply before submitting",
      });
    }

    const blog = await Blog.findById(blogId);
    if (!blog) {
      return res.status(404).json({
        success: false,
        message: "Blog not found",
      });
    }

    const parentComment = await Comment.findById(parentCommentId);
    if (!parentComment) {
      return res.status(404).json({
        success: false,
        message: "Parent comment not found",
      });
    }

    const newReply = await Comment.create({
      blog: blogId,
      parentComment: parentCommentId,
      comment: reply.trim(),
      user: userId,
    });

    await newReply.populate({
      path: "user",
      select: "name email username profilePic",
    });

    await Comment.findByIdAndUpdate(parentCommentId, {
      $push: { replies: newReply._id },
    });

    return res.status(201).json({
      success: true,
      message: "Reply added successfully",
      newReply,
    });
  } catch (error) {
    console.log(error);
    return res.status(500).json({
      success: false,
      message: "Something went wrong on our side",
    });
  }
}

async function searchBlogs(req, res) {
  try {
    const search = req.query.search?.trim() || "";
    const tag = req.query.tag?.trim() || "";

    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 4;
    const skip = (page - 1) * limit;

    const query = { draft: false };

    if (tag) {
      const safeTag = escapeRegex(tag);
      query.tags = { $regex: safeTag, $options: "i" };
    } else if (search) {
      const safeSearch = escapeRegex(search);
      query.$or = [
        { title: { $regex: safeSearch, $options: "i" } },
        { description: { $regex: safeSearch, $options: "i" } },
        { tags: { $regex: safeSearch, $options: "i" } },
      ];
    }

    const totalBlogs = await Blog.countDocuments(query);
    const totalPages = Math.ceil(totalBlogs / limit);

    const blogs = await Blog.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate({
        path: "creator",
        select: "name email profilePic username",
      });

    return res.status(200).json({
      success: true,
      blogs,
      hasMore: skip + blogs.length < totalBlogs,
      totalPages,
      currentPage: page,
    });
  } catch (error) {
    console.log(error);
    return res.status(500).json({
      success: false,
      message: "Something went wrong on our side",
    });
  }
}

module.exports = {
  commentBlog,
  deleteComment,
  editComment,
  likeComment,
  addNestedComment,
  searchBlogs,
};