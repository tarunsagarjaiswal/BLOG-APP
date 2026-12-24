import React, { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import axios from "axios";
import toast from "react-hot-toast";
import { setisOpen } from "../utils/commentSlice";
import {
  deleteCommentAndReply,
  setCommentAction,
  setCommentLikes,
  setReplies,
  setUpdatedComments,
} from "../utils/selectedBlogSlice";
import formatDate from "../utils/fromatDate";

function Comment() {
  const selectedBlog = useSelector((state) => state.selectedBlogSlice || {});
  const blogID = selectedBlog._id;
  const comments = selectedBlog.comments || [];
  const creatorId = selectedBlog.creator?._id;

  const { token, id: userId } = useSelector((state) => state.user || {});
  const dispatch = useDispatch();

  const [comment, setComment] = useState("");
  const [isPosting, setIsPosting] = useState(false);
  const [activeReply, setActiveReply] = useState(null);
  const [currentPopup, setCurrentPopup] = useState(null);
  const [currentEditComment, setCurrentEditComment] = useState(null);

  async function handleComment() {
    if (!token) {
      toast.error("Please sign in to post a comment");
      return;
    }

    if (!comment.trim()) {
      toast.error("Please write something first");
      return;
    }

    setIsPosting(true);
    try {
      const res = await axios.post(
        `${import.meta.env.VITE_BACKEND_URL}/blogs/comment/${blogID}`,
        { comment: comment.trim() },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      toast.success(res?.data?.message || "Comment added");
      setComment("");
      dispatch(setCommentAction(res?.data?.newComment));
    } catch (error) {
      toast.error(error?.response?.data?.message || "Failed to add comment");
    } finally {
      setIsPosting(false);
    }
  }

  return (
    <>
      {/* Dark overlay behind drawer - clicking it closes the drawer */}
      <div
        onClick={() => dispatch(setisOpen(false))}
        className="fixed inset-0 bg-black/30 z-30"
      />

      {/* Drawer Panel */}
      <aside className="p-5 h-screen bg-white fixed top-0 right-0 z-40 border-l w-full sm:w-96 md:w-[420px] border-gray-200 shadow-2xl overflow-y-auto">
        <div className="flex justify-between items-center pb-3 border-b border-gray-200">
          <h2 className="text-xl font-semibold text-gray-900">
            Comments ({comments.length})
          </h2>
          <button
            type="button"
            onClick={() => dispatch(setisOpen(false))}
            aria-label="Close comments"
            className="p-1.5 text-gray-500 hover:text-gray-900 cursor-pointer"
          >
            <i className="flex fi fi-br-cross-small text-2xl"></i>
          </button>
        </div>

        {/* Add Top-Level Comment Box */}
        <div className="mt-4">
          <textarea
            placeholder="Write a comment..."
            value={comment}
            className="resize-none h-28 w-full p-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-400 text-base shadow-sm"
            onChange={(e) => setComment(e.target.value)}
          />

          <button
            type="button"
            disabled={isPosting}
            onClick={handleComment}
            className="mt-3 cursor-pointer bg-gray-800 hover:bg-gray-900 disabled:opacity-50 font-semibold rounded-xl px-5 py-2.5 text-sm text-white transition-colors"
          >
            {isPosting ? "Adding..." : "Add Comment"}
          </button>
        </div>

        {/* Comments List */}
        <div className="mt-6">
          {comments.length === 0 ? (
            <p className="text-center text-gray-400 text-sm py-8">
              No comments yet. Be the first to comment!
            </p>
          ) : (
            <DisplayComment
              comments={comments}
              userId={userId}
              blogID={blogID}
              token={token}
              activeReply={activeReply}
              setActiveReply={setActiveReply}
              currentPopup={currentPopup}
              setCurrentPopup={setCurrentPopup}
              currentEditComment={currentEditComment}
              setCurrentEditComment={setCurrentEditComment}
              creatorId={creatorId}
            />
          )}
        </div>
      </aside>
    </>
  );
}

function DisplayComment({
  comments,
  userId,
  blogID,
  token,
  activeReply,
  setActiveReply,
  currentPopup,
  setCurrentPopup,
  currentEditComment,
  setCurrentEditComment,
  creatorId,
}) {
  const [reply, setReply] = useState("");
  const [updatedCommentContent, setUpdatedCommentContent] = useState("");

  const dispatch = useDispatch();

  async function handleReply(parentCommentId) {
    if (!token) {
      toast.error("Please sign in to reply");
      return;
    }

    if (!reply.trim()) {
      toast.error("Please write a reply first");
      return;
    }

    try {
      const res = await axios.post(
        `${import.meta.env.VITE_BACKEND_URL}/comment/${parentCommentId}/${blogID}`,
        { reply: reply.trim() },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      toast.success(res?.data?.message || "Reply added");
      setActiveReply(null);
      setReply("");
      dispatch(setReplies(res?.data?.newReply));
    } catch (error) {
      toast.error(error?.response?.data?.message || "Something went wrong");
    }
  }

  async function handleCommentLike(commentId) {
    if (!token) {
      toast.error("Please sign in to like comments");
      return;
    }

    try {
      const res = await axios.patch(
        `${import.meta.env.VITE_BACKEND_URL}/blogs/like-comment/${commentId}`,
        {},
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      toast.success(res?.data?.message || "Updated like");
      dispatch(setCommentLikes({ commentId, userId }));
    } catch (error) {
      toast.error(error?.response?.data?.message || "Something went wrong");
    }
  }

  function handleActiveReply(id) {
    setReply("");
    setActiveReply((prev) => (prev === id ? null : id));
  }

  async function handleCommentUpdate(id) {
    if (!updatedCommentContent.trim()) {
      toast.error("Comment cannot be empty");
      return;
    }

    try {
      const res = await axios.patch(
        `${import.meta.env.VITE_BACKEND_URL}/blogs/edit-comment/${id}`,
        { updatedCommentContent: updatedCommentContent.trim() },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      toast.success(res?.data?.message || "Comment updated");
      dispatch(setUpdatedComments(res?.data?.updatedComment));
    } catch (error) {
      toast.error(error?.response?.data?.message || "Something went wrong");
    } finally {
      setUpdatedCommentContent("");
      setCurrentEditComment(null);
      setCurrentPopup(null);
    }
  }

  async function handleCommentDelete(id) {
    try {
      const res = await axios.delete(
        `${import.meta.env.VITE_BACKEND_URL}/blogs/delete-comment/${id}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      toast.success(res?.data?.message || "Comment deleted");
      dispatch(deleteCommentAndReply(id));
    } catch (error) {
      toast.error(error?.response?.data?.message || "Something went wrong");
    } finally {
      setUpdatedCommentContent("");
      setCurrentEditComment(null);
      setCurrentPopup(null);
    }
  }

  return comments?.map((item) => {
    const commenterName = item?.user?.name || "Deleted User";
    const commenterAvatar =
      item?.user?.profilePic ||
      `https://api.dicebear.com/10.x/initials/svg?seed=${encodeURIComponent(
        commenterName
      )}`;
    const isCommentOwner = item?.user?._id === userId;
    const canModify = Boolean(userId && (creatorId === userId || isCommentOwner));

    return (
      <div key={item._id} className="border-t border-gray-100">
        {currentEditComment === item._id ? (
          <div className="py-4">
            <textarea
              value={updatedCommentContent}
              placeholder="Edit comment..."
              className="resize-none h-24 w-full p-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-100 text-base shadow-sm"
              onChange={(e) => setUpdatedCommentContent(e.target.value)}
            />
            <div className="flex items-center gap-2 mt-2">
              <button
                type="button"
                onClick={() => {
                  setCurrentEditComment(null);
                  setCurrentPopup(null);
                  setUpdatedCommentContent("");
                }}
                className="cursor-pointer bg-gray-200 hover:bg-gray-300 text-gray-800 text-sm font-semibold rounded-lg px-4 py-1.5"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => handleCommentUpdate(item._id)}
                className="cursor-pointer bg-green-600 hover:bg-green-700 text-white text-sm font-semibold rounded-lg px-4 py-1.5"
              >
                Save
              </button>
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-2.5 py-4">
            {/* Header Row: Avatar, Name, Date, Options Menu */}
            <div className="w-full flex justify-between items-start gap-2">
              <div className="flex items-center gap-3 min-w-0">
                <img
                  className="w-9 h-9 rounded-full object-cover border border-gray-200 shrink-0"
                  src={commenterAvatar}
                  alt={commenterName}
                />
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-gray-900 truncate">
                    {commenterName}
                  </p>
                  <p className="text-xs text-gray-500">
                    {formatDate(item.createdAt)}
                  </p>
                </div>
              </div>

              {canModify && (
                <div className="relative">
                  <button
                    type="button"
                    onClick={() =>
                      setCurrentPopup((prev) =>
                        prev === item._id ? null : item._id
                      )
                    }
                    className="p-1 text-gray-500 hover:text-gray-900 cursor-pointer"
                  >
                    <i className="flex fi fi-bs-menu-dots"></i>
                  </button>

                  {currentPopup === item._id && (
                    <div className="absolute right-0 top-7 w-28 bg-white border border-gray-200 rounded-lg shadow-lg overflow-hidden z-10 text-sm">
                      {isCommentOwner && (
                        <button
                          type="button"
                          onClick={() => {
                            setUpdatedCommentContent(item.comment);
                            setCurrentEditComment(item._id);
                            setCurrentPopup(null);
                          }}
                          className="w-full text-left px-3 py-2 hover:bg-blue-50 text-gray-700 font-medium cursor-pointer"
                        >
                          Edit
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleCommentDelete(item._id)}
                        className="w-full text-left px-3 py-2 hover:bg-red-50 text-red-600 font-medium cursor-pointer"
                      >
                        Delete
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Comment Body */}
            <p className="text-base text-gray-800 break-words leading-relaxed">
              {item.comment}
            </p>

            {/* Footer Row: Likes, Replies Count, Reply Toggle */}
            <div className="flex justify-between items-center text-sm text-gray-600">
              <div className="flex items-center gap-5">
                <button
                  type="button"
                  onClick={() => handleCommentLike(item._id)}
                  className="flex items-center gap-1.5 cursor-pointer hover:text-gray-900"
                >
                  {item?.likes?.includes(userId) ? (
                    <i className="fi fi-sr-thumbs-up text-blue-600"></i>
                  ) : (
                    <i className="fi fi-rr-social-network"></i>
                  )}
                  <span>{item?.likes?.length || 0}</span>
                </button>

                <div className="flex items-center gap-1.5">
                  <i className="fi fi-sr-comment-alt"></i>
                  <span>{item?.replies?.length || 0}</span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => handleActiveReply(item._id)}
                className="text-sm font-medium text-gray-600 hover:text-gray-900 hover:underline cursor-pointer"
              >
                Reply
              </button>
            </div>

            {/* Reply Input Box */}
            {activeReply === item._id && (
              <div className="mt-2">
                <textarea
                  value={reply}
                  placeholder="Write a reply..."
                  className="resize-none h-24 w-full p-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-100 text-sm shadow-sm"
                  onChange={(e) => setReply(e.target.value)}
                />
                <div className="flex gap-2 mt-2">
                  <button
                    type="button"
                    onClick={() => handleReply(item._id)}
                    className="cursor-pointer bg-green-600 hover:bg-green-700 font-semibold rounded-lg px-4 py-1.5 text-sm text-white"
                  >
                    Respond
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveReply(null)}
                    className="cursor-pointer bg-gray-200 hover:bg-gray-300 font-semibold rounded-lg px-4 py-1.5 text-sm text-gray-700"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Nested Replies */}
        {item?.replies?.length > 0 && (
          <div className="pl-4 sm:pl-6 border-l-2 border-gray-200 ml-2">
            <DisplayComment
              comments={item.replies}
              userId={userId}
              blogID={blogID}
              token={token}
              activeReply={activeReply}
              setActiveReply={setActiveReply}
              currentPopup={currentPopup}
              setCurrentPopup={setCurrentPopup}
              currentEditComment={currentEditComment}
              setCurrentEditComment={setCurrentEditComment}
              creatorId={creatorId}
            />
          </div>
        )}
      </div>
    );
  });
}

export default Comment;