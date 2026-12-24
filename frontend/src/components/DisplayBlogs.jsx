import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import axios from "axios";
import toast from "react-hot-toast";
import { useSelector } from "react-redux";
import formatDate from "../utils/fromatDate";

function DisplayBlogs({ blogs = [] }) {
  const { token, id: userId } = useSelector((state) => state.user || {});

  // Keep a local copy of blogs so bookmark icon toggles immediately on click
  const [blogList, setBlogList] = useState(blogs);

  useEffect(() => {
    setBlogList(blogs);
  }, [blogs]);

  async function handleToggleSave(e, blogId) {
    e.preventDefault();
    e.stopPropagation();

    if (!token) {
      toast.error("Please sign in to save blogs");
      return;
    }

    try {
      const res = await axios.patch(
        `${import.meta.env.VITE_BACKEND_URL}/save-blog/${blogId}`,
        {},
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      // Update local bookmark state immediately
      setBlogList((prevBlogs) =>
        prevBlogs.map((blog) => {
          if (blog._id !== blogId) return blog;

          const currentSaves = blog.totalSaves || [];
          const isCurrentlySaved = currentSaves.includes(userId);

          const updatedSaves = isCurrentlySaved
            ? currentSaves.filter((id) => id !== userId)
            : [...currentSaves, userId];

          return { ...blog, totalSaves: updatedSaves };
        })
      );

      toast.success(res?.data?.message || "Updated saved status");
    } catch (error) {
      toast.error(error?.response?.data?.message || "Something went wrong");
    }
  }

  if (!blogList || blogList.length === 0) {
    return (
      <div className="py-12 text-center">
        <h1 className="tracking-tight text-xl sm:text-2xl font-semibold text-gray-500 font-serif">
          No Data Found
        </h1>
      </div>
    );
  }

  return (
    <div className="flex flex-col divide-y divide-gray-200">
      {blogList.map((blog) => {
        const authorName = blog?.creator?.name || "Unknown Author";
        const authorPic =
          blog?.creator?.profilePic ||
          `https://api.dicebear.com/10.x/initials/svg?seed=${encodeURIComponent(
            authorName
          )}`;
        const isSaved = blog?.totalSaves?.includes(userId);

        return (
          <Link
            key={blog._id}
            to={`/blog/${blog.blogId}`}
            className="block py-6 group"
          >
            <div className="flex flex-col-reverse sm:flex-row items-start sm:items-center justify-between gap-5 sm:gap-8 w-full">
              {/* Blog Text Info */}
              <div className="w-full sm:flex-1 flex flex-col gap-2.5 min-w-0">
                <div className="flex items-center gap-2">
                  <img
                    src={authorPic}
                    alt={authorName}
                    className="w-6 h-6 rounded-full object-cover border border-gray-200"
                  />
                  <p className="text-sm font-medium text-gray-700 truncate">
                    {authorName}
                  </p>
                </div>

                <h2 className="font-bold text-xl sm:text-2xl text-gray-900 group-hover:text-blue-600 transition-colors line-clamp-2">
                  {blog.title}
                </h2>

                <p className="text-sm sm:text-base text-gray-600 line-clamp-2">
                  {blog.description}
                </p>

                <div className="flex items-center justify-between sm:justify-start gap-5 mt-2 text-sm text-gray-500">
                  <p>{formatDate(blog.createdAt)}</p>

                  <div className="flex items-center gap-5 text-base">
                    <div className="flex items-center gap-1.5">
                      <i className="fi fi-rr-social-network pt-0.5"></i>
                      <span>{blog?.likes?.length || 0}</span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <i className="fi fi-sr-comment-alt pt-0.5"></i>
                      <span>{blog?.comments?.length || 0}</span>
                    </div>

                    <button
                      type="button"
                      onClick={(e) => handleToggleSave(e, blog._id)}
                      aria-label={isSaved ? "Remove bookmark" : "Bookmark blog"}
                      className="cursor-pointer flex items-center text-gray-600 hover:text-black transition-colors"
                    >
                      {isSaved ? (
                        <i className="fi fi-sr-bookmark text-blue-600"></i>
                      ) : (
                        <i className="fi fi-rr-bookmark"></i>
                      )}
                    </button>
                  </div>
                </div>
              </div>

              {/* Cover Thumbnail */}
              <div className="w-full sm:w-48 md:w-56 shrink-0">
                <img
                  src={blog.image}
                  alt={blog.title}
                  className="w-full aspect-video sm:aspect-[16/10] object-cover rounded-xl border border-gray-100"
                />
              </div>
            </div>
          </Link>
        );
      })}
    </div>
  );
}

export default DisplayBlogs;