import axios from "axios";
import React, { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { updateSetting } from "../utils/userSlice";

function Setting() {
  const { token, showLikedBlogs, showSavedBlogs } = useSelector(
    (state) => state.user || {}
  );

  const navigate = useNavigate();
  const dispatch = useDispatch();

  const [isSaving, setIsSaving] = useState(false);
  const [data, setData] = useState({
    showSavedBlogs: showSavedBlogs ?? false,
    showLikedBlogs: showLikedBlogs ?? true,
  });

  useEffect(() => {
    if (!token) {
      navigate("/signin");
    }
  }, [token, navigate]);

  async function handleVisibility() {
    if (isSaving) return;

    setIsSaving(true);
    try {
      const res = await axios.patch(
        `${import.meta.env.VITE_BACKEND_URL}/change-liked-saved-blog-visibilty`,
        data,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      toast.success(res?.data?.message || "Settings updated");
      dispatch(updateSetting(data));
      navigate(-1);
    } catch (error) {
      toast.error(error?.response?.data?.message || "Something went wrong");
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div className="w-full px-4 py-10 sm:py-14">
      <div className="w-full max-w-md mx-auto bg-white border border-gray-200 rounded-2xl shadow-sm p-6 sm:p-8 flex flex-col gap-6">
        <h1 className="text-2xl sm:text-3xl text-gray-900 font-bold text-center tracking-tight">
          Privacy Settings
        </h1>

        {/* Show Liked Blogs */}
        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="showLikedBlogs"
            className="text-xs text-gray-600 font-semibold uppercase tracking-wider pl-1"
          >
            Show Liked Blogs on Profile
          </label>
          <select
            id="showLikedBlogs"
            onChange={(e) =>
              setData((prev) => ({
                ...prev,
                showLikedBlogs: e.target.value === "true",
              }))
            }
            className="h-12 bg-gray-50 border border-gray-200 rounded-xl px-3.5 text-sm text-gray-800 focus:outline-none focus:bg-white focus:border-gray-400 transition-all shadow-sm"
            value={String(data.showLikedBlogs)}
          >
            <option value="true">Public (Everyone can see)</option>
            <option value="false">Private (Only me)</option>
          </select>
        </div>

        {/* Show Saved Blogs */}
        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="showSavedBlogs"
            className="text-xs text-gray-600 font-semibold uppercase tracking-wider pl-1"
          >
            Show Saved Blogs on Profile
          </label>
          <select
            id="showSavedBlogs"
            onChange={(e) =>
              setData((prev) => ({
                ...prev,
                showSavedBlogs: e.target.value === "true",
              }))
            }
            className="h-12 bg-gray-50 border border-gray-200 rounded-xl px-3.5 text-sm text-gray-800 focus:outline-none focus:bg-white focus:border-gray-400 transition-all shadow-sm"
            value={String(data.showSavedBlogs)}
          >
            <option value="true">Public (Everyone can see)</option>
            <option value="false">Private (Only me)</option>
          </select>
        </div>

        <button
          type="button"
          disabled={isSaving}
          className="mt-2 w-full bg-blue-600 hover:bg-blue-700 disabled:bg-blue-300 disabled:cursor-not-allowed text-white font-semibold py-2.5 px-6 rounded-xl shadow-sm transition-all active:scale-95 cursor-pointer text-base"
          onClick={handleVisibility}
        >
          {isSaving ? "Saving..." : "Save Settings"}
        </button>
      </div>
    </div>
  );
}

export default Setting;