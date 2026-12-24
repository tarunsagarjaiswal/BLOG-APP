import axios from "axios";
import React, { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { Link, Navigate, useLocation, useParams } from "react-router-dom";
import { useSelector } from "react-redux";
import { handleFollowCreator } from "./BlogPage";
import DisplayBlogs from "../components/DisplayBlogs";
import { ProfileSkeleton } from "../components/Skeleton";

function ProfilePage() {
  const { username } = useParams();
  const location = useLocation();

  const [userData, setUserData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  const { token, id: userId } = useSelector((state) => state.user || {});

  useEffect(() => {
    async function fetchUserDetails() {
      setLoading(true);
      setNotFound(false);

      try {
        const cleanUsername = username?.replace(/^@/, "");
        const res = await axios.get(
          `${import.meta.env.VITE_BACKEND_URL}/users/${cleanUsername}`
        );

        if (res?.data?.user) {
          setUserData(res.data.user);
        } else {
          setNotFound(true);
        }
      } catch (error) {
        setNotFound(true);
        toast.error(error?.response?.data?.message || "User not found");
      } finally {
        setLoading(false);
      }
    }

    fetchUserDetails();
  }, [username]);

  // Works whether followers contains populated user objects OR plain string IDs
  const isFollowing = Boolean(
    userData?.followers?.some((follower) => {
      const followerId =
        typeof follower === "string" ? follower : follower?._id;
      return followerId === userId;
    })
  );

  const isOwnProfile = Boolean(userId && userData?._id === userId);

  async function onToggleFollow() {
    if (!userData?._id) return;

    const result = await handleFollowCreator(userData._id, token);
    if (!result?.success) return;

    // Update followers list immediately so count and button text stay in sync
    setUserData((prev) => {
      if (!prev) return prev;
      const currentFollowers = prev.followers || [];

      if (result.isFollowed) {
        return {
          ...prev,
          followers: [...currentFollowers, { _id: userId }],
        };
      } else {
        return {
          ...prev,
          followers: currentFollowers.filter((follower) => {
            const followerId =
              typeof follower === "string" ? follower : follower?._id;
            return followerId !== userId;
          }),
        };
      }
    });
  }

  function renderActiveTab() {
    const basePath = `/${username}`;
    const userBlogs = userData?.blog || [];

    if (location.pathname === basePath) {
      const publishedBlogs = userBlogs.filter((blog) => !blog.draft);
      return <DisplayBlogs blogs={publishedBlogs} />;
    }

    if (location.pathname === `${basePath}/saved-blogs`) {
      const canViewSaved = userData?.showSavedBlogs || isOwnProfile;
      return canViewSaved ? (
        <DisplayBlogs blogs={userData?.saveBlogs || []} />
      ) : (
        <p className="py-12 text-center text-gray-500 font-medium">
          This user's saved blogs are private.
        </p>
      );
    }

    if (location.pathname === `${basePath}/draft-blogs`) {
      if (!isOwnProfile) {
        return <Navigate to={basePath} replace />;
      }
      const draftBlogs = userBlogs.filter((blog) => blog.draft);
      return <DisplayBlogs blogs={draftBlogs} />;
    }

    // Default: liked-blogs tab
    const canViewLiked = userData?.showLikedBlogs || isOwnProfile;
    return canViewLiked ? (
      <DisplayBlogs blogs={userData?.likeBlogs || []} />
    ) : (
      <p className="py-12 text-center text-gray-500 font-medium">
        This user's liked blogs are private.
      </p>
    );
  }

  if (loading) {
    return <ProfileSkeleton />;
  }

  if (notFound || !userData) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center">
        <h1 className="text-2xl font-bold text-gray-700">User not found</h1>
        <Link
          to="/"
          className="inline-block mt-4 text-blue-600 hover:underline font-medium"
        >
          Go back to Home
        </Link>
      </div>
    );
  }

  const profileAvatar =
    userData.profilePic ||
    `https://api.dicebear.com/10.x/initials/svg?seed=${encodeURIComponent(
      userData.name || "User"
    )}`;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-10 flex flex-col-reverse lg:flex-row gap-8 lg:gap-12">
      {/* Main Content: User Name + Tabs + Blogs */}
      <div className="w-full lg:w-[68%] min-w-0">
        <div className="hidden lg:flex justify-between items-center mb-6">
          <h1 className="text-3xl sm:text-4xl font-bold text-gray-900 truncate">
            {userData.name}
          </h1>
        </div>

        {/* Navigation Tabs (horizontally scrollable on small phones) */}
        <nav className="border-b border-gray-200 mb-6 overflow-x-auto">
          <ul className="flex gap-6 whitespace-nowrap text-sm sm:text-base font-medium text-gray-500">
            <li className="pb-3">
              <Link
                to={`/${username}`}
                className={
                  location.pathname === `/${username}`
                    ? "text-gray-900 border-b-2 border-gray-900 pb-3"
                    : "hover:text-gray-900"
                }
              >
                Home
              </Link>
            </li>

            <li className="pb-3">
              <Link
                to={`/${username}/saved-blogs`}
                className={
                  location.pathname === `/${username}/saved-blogs`
                    ? "text-gray-900 border-b-2 border-gray-900 pb-3"
                    : "hover:text-gray-900"
                }
              >
                Saved Blogs
              </Link>
            </li>

            {isOwnProfile && (
              <li className="pb-3">
                <Link
                  to={`/${username}/draft-blogs`}
                  className={
                    location.pathname === `/${username}/draft-blogs`
                      ? "text-gray-900 border-b-2 border-gray-900 pb-3"
                      : "hover:text-gray-900"
                  }
                >
                  Draft Blogs
                </Link>
              </li>
            )}

            <li className="pb-3">
              <Link
                to={`/${username}/liked-blogs`}
                className={
                  location.pathname === `/${username}/liked-blogs`
                    ? "text-gray-900 border-b-2 border-gray-900 pb-3"
                    : "hover:text-gray-900"
                }
              >
                Liked Blogs
              </Link>
            </li>
          </ul>
        </nav>

        {renderActiveTab()}
      </div>

      {/* Sidebar: Avatar, Bio, Follow/Edit Button, Following List */}
      <aside className="w-full lg:w-[32%] lg:border-l border-gray-200 lg:pl-8 lg:min-h-[calc(100vh-80px)]">
        <div className="flex flex-col gap-3">
          <div className="flex items-center lg:flex-col lg:items-start gap-4">
            <img
              className="w-16 h-16 sm:w-20 sm:h-20 rounded-full object-cover border border-gray-200 shrink-0"
              src={profileAvatar}
              alt={userData.name}
            />

            <div>
              <p className="text-xl font-bold text-gray-900">{userData.name}</p>
              <p className="text-sm text-gray-500">@{userData.username}</p>
              <p className="text-sm text-gray-600 mt-1">
                {userData.followers?.length ?? 0} Followers
              </p>
            </div>
          </div>

          {userData.bio && (
            <p className="text-sm text-gray-600 leading-relaxed mt-1 break-words">
              {userData.bio}
            </p>
          )}

          <div className="mt-2">
            {isOwnProfile ? (
              <Link
                to="/edit-profile"
                className="inline-block bg-green-600 hover:bg-green-700 text-white text-sm font-semibold py-2 px-5 rounded-full transition-colors"
              >
                Edit Profile
              </Link>
            ) : (
              <button
                type="button"
                onClick={onToggleFollow}
                className={`cursor-pointer text-sm font-semibold py-2 px-5 rounded-full transition-colors ${
                  isFollowing
                    ? "bg-gray-200 hover:bg-gray-300 text-gray-800"
                    : "bg-green-600 hover:bg-green-700 text-white"
                }`}
              >
                {isFollowing ? "Following" : "Follow"}
              </button>
            )}
          </div>

          {/* Following List */}
          {userData.following && userData.following.length > 0 && (
            <div className="mt-6 pt-6 border-t border-gray-200">
              <h2 className="font-semibold text-base text-gray-900 mb-3">
                Following ({userData.following.length})
              </h2>

              <div className="flex flex-col gap-3">
                {userData.following.map((followedUser) => (
                  <Link
                    key={followedUser._id}
                    to={`/@${followedUser.username}`}
                    className="flex items-center gap-2.5 group"
                  >
                    <img
                      className="w-7 h-7 rounded-full object-cover border border-gray-200 shrink-0"
                      src={
                        followedUser.profilePic ||
                        `https://api.dicebear.com/10.x/initials/svg?seed=${encodeURIComponent(
                          followedUser.name || "User"
                        )}`
                      }
                      alt={followedUser.name}
                    />
                    <span className="text-sm font-medium text-gray-700 group-hover:underline truncate">
                      {followedUser.name}
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}

export default ProfilePage;