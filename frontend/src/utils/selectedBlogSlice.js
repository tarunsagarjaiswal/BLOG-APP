import { createSlice } from "@reduxjs/toolkit";

function getInitialSelectedBlog() {
  try {
    const raw = localStorage.getItem("selectedBlog");
    if (!raw || raw === "undefined") {
      return {};
    }
    return JSON.parse(raw) || {};
  } catch {
    return {};
  }
}

const selectedBlogSlice = createSlice({
  name: "selectedBlogSlice",
  initialState: getInitialSelectedBlog(),
  reducers: {
    addSelectedBlog(state, action) {
      localStorage.setItem("selectedBlog", JSON.stringify(action.payload));
      return action.payload;
    },

    removeSelectedBlog() {
      localStorage.removeItem("selectedBlog");
      return {};
    },

    changeLikes(state, action) {
      const userId = action.payload;
      if (!state.likes) state.likes = [];

      if (state.likes.includes(userId)) {
        state.likes = state.likes.filter((id) => id !== userId);
      } else {
        state.likes.push(userId);
      }
    },

    changeSaves(state, action) {
      const userId = action.payload;
      if (!state.totalSaves) state.totalSaves = [];

      if (state.totalSaves.includes(userId)) {
        state.totalSaves = state.totalSaves.filter((id) => id !== userId);
      } else {
        state.totalSaves.push(userId);
      }
    },

    toggleCreatorFollow(state, action) {
      const userId = action.payload;
      if (!state.creator) return;
      if (!state.creator.followers) state.creator.followers = [];

      if (state.creator.followers.includes(userId)) {
        state.creator.followers = state.creator.followers.filter(
          (id) => id !== userId
        );
      } else {
        state.creator.followers.push(userId);
      }
    },

    setCommentAction(state, action) {
      if (!state.comments) state.comments = [];
      state.comments.push(action.payload);
    },

    setCommentLikes(state, action) {
      const { commentId, userId } = action.payload;

      function toggleLike(comments) {
        return comments.map((comment) => {
          if (comment._id === commentId) {
            const alreadyLiked = comment.likes.includes(userId);
            const updatedLikes = alreadyLiked
              ? comment.likes.filter((id) => id !== userId)
              : [...comment.likes, userId];

            return { ...comment, likes: updatedLikes };
          }

          if (comment.replies && comment.replies.length > 0) {
            return { ...comment, replies: toggleLike(comment.replies) };
          }

          return comment;
        });
      }

      if (state.comments) {
        state.comments = toggleLike(state.comments);
      }
    },

    setReplies(state, action) {
      const newReply = action.payload;
      if (!newReply || !state.comments) return;

      function insertReply(comments) {
        return comments.map((comment) => {
          if (comment._id === newReply.parentComment) {
            return {
              ...comment,
              replies: [...(comment.replies || []), newReply],
            };
          }

          if (comment.replies && comment.replies.length > 0) {
            return {
              ...comment,
              replies: insertReply(comment.replies),
            };
          }

          return comment;
        });
      }

      state.comments = insertReply(state.comments);
    },

    setUpdatedComments(state, action) {
      const updated = action.payload;
      if (!updated || !state.comments) return;

      function updateComment(comments) {
        return comments.map((comment) => {
          if (comment._id === updated._id) {
            return { ...comment, comment: updated.comment };
          }

          if (comment.replies && comment.replies.length > 0) {
            return { ...comment, replies: updateComment(comment.replies) };
          }

          return comment;
        });
      }

      state.comments = updateComment(state.comments);
    },

    deleteCommentAndReply(state, action) {
      const commentIdToDelete = action.payload;

      function removeComment(comments) {
        if (!comments) return [];

        return comments
          .filter((comment) => comment._id !== commentIdToDelete)
          .map((comment) => {
            if (comment.replies && comment.replies.length > 0) {
              return { ...comment, replies: removeComment(comment.replies) };
            }
            return comment;
          });
      }

      state.comments = removeComment(state.comments);
    },
  },
});

export const {
  addSelectedBlog,
  removeSelectedBlog,
  changeLikes,
  changeSaves,
  toggleCreatorFollow,
  setCommentAction,
  setCommentLikes,
  setReplies,
  setUpdatedComments,
  deleteCommentAndReply,
} = selectedBlogSlice.actions;

export default selectedBlogSlice.reducer;