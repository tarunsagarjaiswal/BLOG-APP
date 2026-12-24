const express = require("express");
const {
  getBlogs,
  createBlog,
  getBlog,
  updateBlog,
  deleteBlog,
  likeBlog,
  saveBlog,
} = require("../controllers/blogController");
const {
  commentBlog,
  deleteComment,
  editComment,
  likeComment,
  addNestedComment,
  searchBlogs,
} = require("../controllers/commentController");
const verifyUser = require("../middlewares/auth");
const upload = require("../utils/multer");

const route = express.Router();

// Blog CRUD
route.post(
  "/blogs",
  verifyUser,
  upload.fields([{ name: "image", maxCount: 1 }, { name: "images" }]),
  createBlog
);
route.get("/blogs", getBlogs);
route.get("/blogs/:blogId", getBlog);
route.patch(
  "/blogs/:id",
  verifyUser,
  upload.fields([{ name: "image", maxCount: 1 }, { name: "images" }]),
  updateBlog
);
route.delete("/blogs/:id", verifyUser, deleteBlog);

// Blog Likes & Bookmarks
route.post("/blogs/like/:id", verifyUser, likeBlog);
route.patch("/save-blog/:id", verifyUser, saveBlog);

// Comments & Nested Replies
route.post("/blogs/comment/:id", verifyUser, commentBlog);
route.delete("/blogs/delete-comment/:id", verifyUser, deleteComment);
route.patch("/blogs/edit-comment/:id", verifyUser, editComment);
route.patch("/blogs/like-comment/:id", verifyUser, likeComment);
route.post("/comment/:parentCommentId/:id", verifyUser, addNestedComment);

// Search & Tags
route.get("/search-blogs", searchBlogs);

module.exports = route;