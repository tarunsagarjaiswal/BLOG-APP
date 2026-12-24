import axios from "axios";
import React, { useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import { useSelector } from "react-redux";
import { useNavigate, useParams } from "react-router-dom";
import EditorJS from "@editorjs/editorjs";
import Header from "@editorjs/header";
import List from "@editorjs/list";
import Marker from "@editorjs/marker";
import Underline from "@editorjs/underline";
import Embed from "@editorjs/embed";
import TextVariantTune from "@editorjs/text-variant-tune";
import RawTool from "@editorjs/raw";
import ImageTool from "@editorjs/image";
// If you install @editorjs/code later, uncomment the line below and add `code: CodeTool` inside tools:
// import CodeTool from "@editorjs/code";

const EMPTY_BLOG_STATE = {
  title: "",
  description: "",
  image: null,
  content: null,
  tags: [],
  draft: false,
};

function AddBlog() {
  const { id } = useParams();
  const navigate = useNavigate();

  const { token } = useSelector((state) => state.user || {});
  const selectedBlog = useSelector((state) => state.selectedBlogSlice || {});

  const [blogData, setBlogData] = useState(EMPTY_BLOG_STATE);
  const [tagInput, setTagInput] = useState("");
  const [coverPreview, setCoverPreview] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const editorjsRef = useRef(null);

  // Redirect unauthenticated users to sign in
  useEffect(() => {
    if (!token) {
      navigate("/signin");
    }
  }, [token, navigate]);

  // Safely create and clean up object URL for cover image preview
  useEffect(() => {
    if (!blogData.image) {
      setCoverPreview(null);
      return;
    }

    if (typeof blogData.image === "string") {
      setCoverPreview(blogData.image);
      return;
    }

    const objectUrl = URL.createObjectURL(blogData.image);
    setCoverPreview(objectUrl);

    return () => URL.revokeObjectURL(objectUrl);
  }, [blogData.image]);

  function addTag(rawValue) {
    const value = rawValue.trim().toLowerCase().replace(/\s+/g, "-");
    const currentTags = blogData.tags || [];

    if (!value) return;

    if (currentTags.length >= 10) {
      toast.error("Maximum 10 tags allowed");
      return;
    }

    if (currentTags.includes(value)) {
      toast.error("Tag already added");
      return;
    }

    setBlogData((prev) => ({ ...prev, tags: [...currentTags, value] }));
    setTagInput("");
  }

  function deleteTag(indexToRemove) {
    setBlogData((prev) => ({
      ...prev,
      tags: prev.tags.filter((_, idx) => idx !== indexToRemove),
    }));
  }

  function handleTagKeyDown(e) {
    if (e.code === "Space") {
      e.preventDefault();
      return;
    }

    if (e.key === "Enter") {
      e.preventDefault();
      addTag(tagInput);
    }
  }

  async function handlePost() {
    if (isSubmitting) return;

    setIsSubmitting(true);
    const formData = new FormData();
    formData.append("title", blogData.title);
    formData.append("description", blogData.description);

    if (blogData.image) {
      formData.append("image", blogData.image);
    }

    formData.append("content", JSON.stringify(blogData.content));
    formData.append("tags", JSON.stringify(blogData.tags || []));
    formData.append("draft", blogData.draft);

    // Attach inline Editor.js image files
    blogData.content?.blocks?.forEach((block) => {
      if (block.type === "image" && block.data?.file?.image) {
        formData.append("images", block.data.file.image);
      }
    });

    try {
      const res = await axios.post(
        `${import.meta.env.VITE_BACKEND_URL}/blogs`,
        formData,
        {
          headers: {
            "Content-Type": "multipart/form-data",
            Authorization: `Bearer ${token}`,
          },
        }
      );

      toast.success(res?.data?.message || "Blog published");
      navigate("/");
    } catch (error) {
      toast.error(error?.response?.data?.message || "Something went wrong");
    } finally {
      setIsSubmitting(false);
    }
  }

  async function updatePost() {
    if (isSubmitting) return;

    setIsSubmitting(true);
    const formData = new FormData();
    formData.append("title", blogData.title);
    formData.append("description", blogData.description);

    // Only upload cover image if the user picked a new File
    if (blogData.image && typeof blogData.image !== "string") {
      formData.append("image", blogData.image);
    }

    formData.append("content", JSON.stringify(blogData.content));
    formData.append("tags", JSON.stringify(blogData.tags || []));
    formData.append("draft", blogData.draft);

    const existingImages = [];
    blogData.content?.blocks?.forEach((block) => {
      if (block.type === "image") {
        if (block.data?.file?.image) {
          formData.append("images", block.data.file.image);
        } else if (block.data?.file?.url) {
          existingImages.push({
            url: block.data.file.url,
            imageId: block.data.file.imageId,
          });
        }
      }
    });

    formData.append("existingImages", JSON.stringify(existingImages));

    try {
      const res = await axios.patch(
        `${import.meta.env.VITE_BACKEND_URL}/blogs/${id}`,
        formData,
        {
          headers: {
            "Content-Type": "multipart/form-data",
            Authorization: `Bearer ${token}`,
          },
        }
      );

      toast.success(res?.data?.message || "Blog updated");
      navigate("/");
    } catch (error) {
      toast.error(error?.response?.data?.message || "Something went wrong");
    } finally {
      setIsSubmitting(false);
    }
  }

  // Initialize EditorJS once when the component mounts
  useEffect(() => {
    if (editorjsRef.current) return;

    const initialEditorData =
      id && selectedBlog?.blogId === id ? selectedBlog.content : {};

    const editorjs = new EditorJS({
      holder: "editorjs",
      placeholder: "Write something amazing...",
      data: initialEditorData,
      tools: {
        header: {
          class: Header,
          inlineToolbar: true,
          config: {
            placeholder: "Enter the heading",
            levels: [2, 3, 4],
            defaultLevel: 3,
          },
        },
        List: {
          class: List,
          inlineToolbar: true,
        },
        // code: CodeTool,
        Marker: {
          class: Marker,
        },
        underline: Underline,
        embed: Embed,
        textVariant: TextVariantTune,
        raw: RawTool,
        image: {
          class: ImageTool,
          inlineToolbar: true,
          config: {
            uploader: {
              uploadByFile: async (file) => {
                return {
                  success: 1,
                  file: {
                    url: URL.createObjectURL(file),
                    image: file,
                  },
                };
              },
            },
          },
        },
      },
      tunes: ["textVariant"],
      onChange: async () => {
        const data = await editorjs.save();
        setBlogData((prev) => ({ ...prev, content: data }));
      },
    });

    editorjsRef.current = editorjs;

    return () => {
      if (editorjsRef.current && editorjsRef.current.destroy) {
        editorjsRef.current.destroy();
        editorjsRef.current = null;
      }
    };
  }, []);

  // Load existing blog when editing, or reset form when switching to /add-blog
  useEffect(() => {
    async function loadBlogForEdit() {
      if (!id) {
        setBlogData(EMPTY_BLOG_STATE);
        if (editorjsRef.current) {
          try {
            await editorjsRef.current.isReady;
            editorjsRef.current.clear();
          } catch {
            // Editor already destroyed
          }
        }
        return;
      }

      // Use Redux data only if it matches the exact blog ID in the URL
      if (selectedBlog?.blogId === id && selectedBlog?.title) {
        setBlogData({
          title: selectedBlog.title || "",
          description: selectedBlog.description || "",
          image: selectedBlog.image || null,
          content: selectedBlog.content || null,
          draft: selectedBlog.draft ?? false,
          tags: selectedBlog.tags || [],
        });
        return;
      }

      try {
        const res = await axios.get(
          `${import.meta.env.VITE_BACKEND_URL}/blogs/${id}`
        );
        const fetchedBlog = res?.data?.getBlog;

        if (fetchedBlog) {
          setBlogData({
            title: fetchedBlog.title || "",
            description: fetchedBlog.description || "",
            image: fetchedBlog.image || null,
            content: fetchedBlog.content || null,
            draft: fetchedBlog.draft ?? false,
            tags: fetchedBlog.tags || [],
          });

          if (editorjsRef.current && fetchedBlog.content) {
            await editorjsRef.current.isReady;
            editorjsRef.current.render(fetchedBlog.content);
          }
        }
      } catch (error) {
        toast.error(error?.response?.data?.message || "Failed to load blog");
      }
    }

    loadBlogForEdit();
  }, [id]);

  // Determine button text dynamically
  function getSubmitButtonText() {
    if (isSubmitting) {
      if (blogData.draft) return "Saving Draft...";
      return id ? "Updating..." : "Publishing...";
    }
    if (blogData.draft) return "Save as Draft";
    return id ? "Update Blog" : "Publish Blog";
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-8 py-6 sm:py-10 mb-12 flex flex-col gap-6">
      {/* Title */}
      <div className="flex flex-col gap-1">
        <p className="text-xs text-gray-500 font-semibold uppercase tracking-wider pl-1">
          Title
        </p>
        <input
          className="w-full text-2xl sm:text-3xl font-bold text-gray-800 bg-transparent border-b border-gray-200 pb-2 focus:outline-none focus:border-gray-400 placeholder:text-gray-300 placeholder:font-normal"
          value={blogData.title}
          onChange={(e) =>
            setBlogData((prev) => ({ ...prev, title: e.target.value }))
          }
          type="text"
          placeholder="Enter your blog title..."
        />
      </div>

      {/* Description */}
      <div className="flex flex-col gap-1">
        <p className="text-xs text-gray-500 font-semibold uppercase tracking-wider pl-1">
          Description
        </p>
        <textarea
          className="w-full h-24 resize-none bg-gray-50 border border-gray-200 rounded-xl p-3 text-gray-700 text-base focus:outline-none focus:bg-white focus:border-gray-400 focus:ring-2 focus:ring-gray-100 transition-all shadow-sm"
          value={blogData.description}
          onChange={(e) =>
            setBlogData((prev) => ({ ...prev, description: e.target.value }))
          }
          placeholder="Write a short description about this post..."
        />
      </div>

      {/* Cover Image */}
      <div className="flex flex-col gap-1">
        <p className="text-xs text-gray-500 font-semibold uppercase tracking-wider pl-1">
          Cover Image
        </p>
        <label
          htmlFor="image"
          className="cursor-pointer block rounded-xl overflow-hidden shadow-sm hover:shadow-md transition-shadow border-2 border-dashed border-gray-300 hover:border-gray-400"
        >
          {coverPreview ? (
            <img
              className="w-full aspect-video object-cover"
              src={coverPreview}
              alt="Cover preview"
            />
          ) : (
            <div className="w-full aspect-video flex flex-col gap-2 justify-center items-center bg-gray-100/50 hover:bg-gray-100 transition-colors">
              <i className="fi fi-rr-picture text-3xl text-gray-400"></i>
              <span className="text-base sm:text-lg font-bold text-gray-600 tracking-wide">
                SELECT COVER IMAGE
              </span>
            </div>
          )}
        </label>
        <input
          className="hidden"
          id="image"
          onChange={(e) => {
            if (e.target.files?.[0]) {
              setBlogData((prev) => ({ ...prev, image: e.target.files[0] }));
            }
          }}
          type="file"
          accept="image/*"
        />
      </div>

      {/* Tags & Draft Settings */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 my-2">
        {/* Tags */}
        <div className="flex flex-col gap-1">
          <p className="text-xs text-gray-500 font-semibold uppercase tracking-wider pl-1">
            Tags
          </p>
          <div className="flex gap-2">
            <input
              type="text"
              value={tagInput}
              onChange={(e) => setTagInput(e.target.value)}
              onKeyDown={handleTagKeyDown}
              placeholder="Type a tag and press Enter..."
              className="flex-1 h-12 bg-gray-50 border border-gray-200 rounded-xl px-3.5 text-sm focus:outline-none focus:bg-white focus:border-gray-400 transition-all shadow-sm"
            />
            <button
              type="button"
              onClick={() => addTag(tagInput)}
              className="px-4 h-12 bg-gray-800 hover:bg-gray-900 text-white text-sm font-semibold rounded-xl cursor-pointer transition-colors"
            >
              Add
            </button>
          </div>

          <div className="flex justify-between mt-1 mb-2 text-xs text-gray-400 font-medium">
            <p>*Press Enter or click Add</p>
            <p>{10 - (blogData.tags?.length || 0)} tags remaining</p>
          </div>

          <div className="flex flex-wrap gap-2">
            {blogData.tags?.map((tag, index) => (
              <div
                key={index}
                className="flex gap-2 items-center bg-gray-200 text-gray-800 text-sm font-medium rounded-full py-1.5 px-3.5 hover:text-white hover:bg-blue-600 transition-colors"
              >
                <span>{tag}</span>
                <i
                  onClick={() => deleteTag(index)}
                  className="cursor-pointer fi fi-rr-cross-circle mt-0.5"
                ></i>
              </div>
            ))}
          </div>
        </div>

        {/* Draft Selector */}
        <div className="flex flex-col gap-1">
          <p className="text-xs text-gray-500 font-semibold uppercase tracking-wider pl-1">
            Save as Draft?
          </p>
          <select
            onChange={(e) =>
              setBlogData((prev) => ({
                ...prev,
                draft: e.target.value === "true",
              }))
            }
            className="h-12 bg-gray-50 border border-gray-200 rounded-xl px-3.5 text-sm focus:outline-none focus:bg-white focus:border-gray-400 transition-all shadow-sm"
            value={String(blogData.draft)}
          >
            <option value="false">No — Publish publicly</option>
            <option value="true">Yes — Save as draft</option>
          </select>
        </div>
      </div>

      {/* Editor.js Content Area */}
      <div className="flex flex-col gap-1 mt-2">
        <p className="text-xs text-gray-500 font-semibold uppercase tracking-wider pl-1">
          Content
        </p>
        <div
          id="editorjs"
          className="w-full min-h-80 border border-gray-200 rounded-xl p-4 sm:p-6 bg-white text-base text-gray-800 shadow-sm"
        ></div>
      </div>

      {/* Submit Button */}
      <div className="flex items-center mt-2">
        <button
          type="button"
          disabled={isSubmitting}
          onClick={id ? updatePost : handlePost}
          className="bg-blue-600 hover:bg-blue-700 disabled:bg-blue-300 disabled:cursor-not-allowed text-white font-semibold px-8 py-3 rounded-xl shadow-sm transition-all active:scale-95 cursor-pointer text-base"
        >
          {getSubmitButtonText()}
        </button>
      </div>
    </div>
  );
}

export default AddBlog;