import axios from "axios";
import React, { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { useDispatch, useSelector } from "react-redux";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  addSelectedBlog,
  changeLikes,
  changeSaves,
  removeSelectedBlog,
  toggleCreatorFollow,
} from "../utils/selectedBlogSlice";
import Comment from "../components/Comment";
import { BlogPageSkeleton } from "../components/Skeleton";
import { setisOpen } from "../utils/commentSlice";
import formatDate from "../utils/fromatDate";

// Shared helper to save/unsave a blog (returns response data or null on error)
export async function handleSaveBlog(id, token) {
  if (!token) {
    toast.error("Please sign in to save blogs");
    return null;
  }

  try {
    const res = await axios.patch(
      `${import.meta.env.VITE_BACKEND_URL}/save-blog/${id}`,
      {},
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );

    toast.success(res?.data?.message || "Updated bookmark");
    return res.data;
  } catch (error) {
    toast.error(error?.response?.data?.message || "Something went wrong");
    return null;
  }
}

// Shared helper to follow/unfollow a creator (returns response data or null on error)
export async function handleFollowCreator(id, token) {
  if (!token) {
    toast.error("Please sign in to follow creators");
    return null;
  }

  try {
    const res = await axios.patch(
      `${import.meta.env.VITE_BACKEND_URL}/follow/${id}`,
      {},
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );

    toast.success(res?.data?.message || "Updated follow status");
    return res.data;
  } catch (error) {
    toast.error(error?.response?.data?.message || "Something went wrong");
    return null;
  }
}

// Estimate reading time based on average 200 words per minute
function calculateReadTime(content) {
  if (!content?.blocks) return "1 min read";

  let wordCount = 0;
  content.blocks.forEach((block) => {
    if (block.data?.text) {
      const plainText = block.data.text.replace(/<[^>]+>/g, " ");
      wordCount += plainText.trim().split(/\s+/).filter(Boolean).length;
    } else if (block.data?.items) {
      block.data.items.forEach((item) => {
        const text = typeof item === "string" ? item : item?.content || "";
        wordCount += text.trim().split(/\s+/).filter(Boolean).length;
      });
    }
  });

  const minutes = Math.max(1, Math.ceil(wordCount / 200));
  return `${minutes} min read`;
}

function BlogPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const dispatch = useDispatch();

  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  const { token, email, id: userId } = useSelector((state) => state.user || {});
  const selectedBlog = useSelector((state) => state.selectedBlogSlice || {});
  const { isOpen } = useSelector((state) => state.commentSlice || {});

  const {
    _id: blogMongoId,
    blogId,
    title,
    description,
    image,
    content,
    tags = [],
    likes = [],
    comments = [],
    totalSaves = [],
    creator,
    createdAt,
  } = selectedBlog;

  const isLiked = likes.includes(userId);
  const isSaved = totalSaves.includes(userId);
  const isFollowing = creator?.followers?.includes(userId);
  const isAuthor = Boolean(email && creator?.email && email === creator.email);

  async function handleLike() {
    if (!token) {
      toast.error("Please sign in to like blogs");
      return;
    }

    try {
      const res = await axios.post(
        `${import.meta.env.VITE_BACKEND_URL}/blogs/like/${blogMongoId}`,
        {},
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      dispatch(changeLikes(userId));
      toast.success(res?.data?.message || "Updated like");
    } catch (error) {
      toast.error(error?.response?.data?.message || "Something went wrong");
    }
  }

  async function onToggleSave() {
    const result = await handleSaveBlog(blogMongoId, token);
    if (result?.success) {
      dispatch(changeSaves(userId));
    }
  }

  async function onToggleFollow() {
    if (!creator?._id) return;
    const result = await handleFollowCreator(creator._id, token);
    if (result?.success) {
      dispatch(toggleCreatorFollow(userId));
    }
  }

  async function handleDeleteBlog() {
    const confirmed = window.confirm(
      "Are you sure you want to delete this blog? This cannot be undone."
    );
    if (!confirmed) return;

    try {
      const res = await axios.delete(
        `${import.meta.env.VITE_BACKEND_URL}/blogs/${blogMongoId}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      toast.success(res?.data?.message || "Blog deleted");
      dispatch(removeSelectedBlog());
      navigate("/");
    } catch (error) {
      toast.error(error?.response?.data?.message || "Failed to delete blog");
    }
  }

  useEffect(() => {
    async function fetchBlogById() {
      setLoading(true);
      setNotFound(false);

      try {
        const res = await axios.get(
          `${import.meta.env.VITE_BACKEND_URL}/blogs/${id}`
        );
        const fetchedBlog = res?.data?.getBlog;

        if (fetchedBlog) {
          dispatch(addSelectedBlog(fetchedBlog));
        } else {
          setNotFound(true);
        }
      } catch (error) {
        setNotFound(true);
        toast.error(error?.response?.data?.message || "Failed to fetch blog");
      } finally {
        setLoading(false);
      }
    }

    fetchBlogById();
    window.scrollTo({ top: 0, behavior: "smooth" });

    return () => {
      if (
        window.location.pathname !== `/edit/${id}` &&
        window.location.pathname !== `/blog/${id}`
      ) {
        dispatch(removeSelectedBlog());
      }
      dispatch(setisOpen(false));
    };
  }, [id, dispatch]);

  if (loading) {
    return <BlogPageSkeleton />;
  }

  if (notFound || !blogMongoId) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center">
        <h1 className="text-2xl font-bold text-gray-700">Blog not found</h1>
        <Link
          to="/"
          className="inline-block mt-4 text-blue-600 hover:underline font-medium"
        >
          Go back to Home
        </Link>
      </div>
    );
  }

  const authorName = creator?.name || "Unknown Author";
  const authorAvatar =
    creator?.profilePic ||
    `https://api.dicebear.com/10.x/initials/svg?seed=${encodeURIComponent(
      authorName
    )}`;

  return (
    <article className="max-w-3xl mx-auto px-4 sm:px-6 py-8 sm:py-10 relative">
      <div className="flex flex-col gap-5">
        {/* Title & Description */}
        <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold text-gray-900 leading-tight break-words">
          {title}
        </h1>

        <p className="text-lg sm:text-xl text-gray-600 leading-relaxed">
          {description}
        </p>

        {/* Author Info Row */}
        <div className="flex flex-wrap items-center justify-between gap-4 py-2">
          <div className="flex items-center gap-3">
            <Link to={`/@${creator?.username}`} className="shrink-0">
              <img
                className="w-11 h-11 rounded-full object-cover border border-gray-200"
                src={authorAvatar}
                alt={authorName}
              />
            </Link>

            <div className="flex flex-col">
              <div className="flex items-center gap-2.5 flex-wrap">
                <Link to={`/@${creator?.username}`}>
                  <span className="hover:underline font-semibold text-base sm:text-lg text-gray-900">
                    {authorName}
                  </span>
                </Link>

                {/* Hide follow button if the logged-in user is the blog author */}
                {creator?._id !== userId && (
                  <>
                    <span className="text-gray-400">·</span>
                    <button
                      type="button"
                      onClick={onToggleFollow}
                      className={`cursor-pointer text-sm font-medium transition-colors ${
                        isFollowing
                          ? "text-gray-600 hover:text-gray-900"
                          : "text-green-600 hover:text-green-700"
                      }`}
                    >
                      {isFollowing ? "Following" : "Follow"}
                    </button>
                  </>
                )}
              </div>

              <div className="flex items-center gap-2 text-xs sm:text-sm text-gray-500">
                <span>{calculateReadTime(content)}</span>
                <span>·</span>
                <span>{formatDate(createdAt)}</span>
              </div>
            </div>
          </div>

          {/* Author Actions (Edit / Delete) */}
          {isAuthor && (
            <div className="flex items-center gap-2">
              <Link
                to={`/edit/${blogId}`}
                className="bg-green-500 hover:bg-green-600 text-white text-sm font-semibold px-4 py-2 rounded-lg transition-colors"
              >
                Edit
              </Link>
              <button
                type="button"
                onClick={handleDeleteBlog}
                className="bg-red-500 hover:bg-red-600 text-white text-sm font-semibold px-4 py-2 rounded-lg cursor-pointer transition-colors"
              >
                Delete
              </button>
            </div>
          )}
        </div>

        {/* Cover Image */}
        {image && (
          <img
            className="w-full max-h-[480px] object-cover rounded-xl border border-gray-100"
            src={image}
            alt={title}
          />
        )}

        {/* Action Bar: Like, Comment, Bookmark */}
        <div className="flex items-center justify-between border-y border-gray-200 py-3 my-1 text-xl text-gray-600">
          <div className="flex items-center gap-6">
            <button
              type="button"
              onClick={handleLike}
              className="flex items-center gap-2 cursor-pointer hover:text-gray-900 transition-colors"
            >
              {isLiked ? (
                <i className="fi fi-sr-thumbs-up text-blue-600"></i>
              ) : (
                <i className="fi fi-rr-social-network"></i>
              )}
              <span className="text-base font-medium">{likes.length}</span>
            </button>

            <button
              type="button"
              onClick={() => dispatch(setisOpen(!isOpen))}
              className="flex items-center gap-2 cursor-pointer hover:text-gray-900 transition-colors"
            >
              <i className="fi fi-sr-comment-alt"></i>
              <span className="text-base font-medium">{comments.length}</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onToggleSave}
            aria-label={isSaved ? "Unsave blog" : "Save blog"}
            className="cursor-pointer hover:text-gray-900 transition-colors"
          >
            {isSaved ? (
              <i className="fi fi-sr-bookmark text-blue-600"></i>
            ) : (
              <i className="fi fi-rr-bookmark"></i>
            )}
          </button>
        </div>

        {/* Blog Content Blocks (Editor.js) */}
        {content?.blocks && (
          <div className="text-gray-800 text-base sm:text-lg leading-relaxed space-y-4">
            {content.blocks.map((block, index) => {
              const blockKey = block.id || index;

              if (block.type === "header") {
                const level = Number(block.data.level);
                if (level === 2) {
                  return (
                    <h2
                      key={blockKey}
                      className="font-bold text-2xl sm:text-3xl text-gray-900 pt-3"
                      dangerouslySetInnerHTML={{ __html: block.data.text }}
                    />
                  );
                }
                if (level === 3) {
                  return (
                    <h3
                      key={blockKey}
                      className="font-bold text-xl sm:text-2xl text-gray-900 pt-2"
                      dangerouslySetInnerHTML={{ __html: block.data.text }}
                    />
                  );
                }
                return (
                  <h4
                    key={blockKey}
                    className="font-bold text-lg sm:text-xl text-gray-900 pt-2"
                    dangerouslySetInnerHTML={{ __html: block.data.text }}
                  />
                );
              }

              if (block.type === "paragraph") {
                return (
                  <p
                    key={blockKey}
                    className="leading-relaxed break-words"
                    dangerouslySetInnerHTML={{ __html: block.data.text }}
                  />
                );
              }

              if (block.type === "list" || block.type === "List") {
                const isUnordered = block.data.style === "unordered";
                const ListTag = isUnordered ? "ul" : "ol";
                const listClasses = isUnordered
                  ? "list-disc ml-6 sm:ml-8 space-y-1.5"
                  : "list-decimal ml-6 sm:ml-8 space-y-1.5";

                return (
                  <ListTag key={blockKey} className={listClasses}>
                    {block.data.items.map((item, itemIdx) => {
                      const itemText =
                        typeof item === "string" ? item : item.content;
                      return (
                        <li
                          key={itemIdx}
                          dangerouslySetInnerHTML={{ __html: itemText }}
                        />
                      );
                    })}
                  </ListTag>
                );
              }

              if (block.type === "image") {
                return (
                  <figure key={blockKey} className="my-6">
                    <img
                      className="w-full rounded-xl object-contain"
                      src={block.data?.file?.url}
                      alt={block.data?.caption || "Blog image"}
                    />
                    {block.data?.caption && (
                      <figcaption className="text-sm text-gray-500 text-center mt-2">
                        {block.data.caption}
                      </figcaption>
                    )}
                  </figure>
                );
              }

              if (block.type === "code") {
                return (
                  <pre
                    key={blockKey}
                    className="bg-gray-900 text-gray-100 p-4 rounded-xl overflow-x-auto text-sm font-mono"
                  >
                    <code>{block.data?.code}</code>
                  </pre>
                );
              }

              if (block.type === "raw") {
                return (
                  <div
                    key={blockKey}
                    className="overflow-x-auto"
                    dangerouslySetInnerHTML={{ __html: block.data?.html || "" }}
                  />
                );
              }

              return null;
            })}
          </div>
        )}

        {/* Tags Section */}
        {tags.length > 0 && (
          <div className="flex flex-wrap gap-2 pt-6 border-t border-gray-200 mt-4">
            {tags.map((tag, index) => (
              <Link
                key={index}
                to={`/tag/${tag}`}
                className="bg-gray-100 hover:bg-blue-600 hover:text-white text-gray-700 text-sm font-medium px-4 py-1.5 rounded-full transition-colors"
              >
                #{tag}
              </Link>
            ))}
          </div>
        )}
      </div>

      {/* Comment Drawer */}
      {isOpen && <Comment />}
    </article>
  );
}

export default BlogPage;