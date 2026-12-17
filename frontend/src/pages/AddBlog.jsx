import axios from 'axios';
import React, { useRef } from 'react'
import { useState } from 'react';
import { useEffect } from 'react';
import toast from 'react-hot-toast';
import { useDispatch, useSelector } from 'react-redux';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import EditorJS from '@editorjs/editorjs';
import Header from '@editorjs/header';
import List from '@editorjs/list';
import CodeTool from '@editorjs/code';
import Marker from '@editorjs/marker';
import Underline from '@editorjs/underline';
import Embed from '@editorjs/embed';
import TextVariantTune from '@editorjs/text-variant-tune';
import RawTool from '@editorjs/raw';
import ImageTool from '@editorjs/image';


function AddBlog({ edit = false }) {
    const { id } = useParams();
    const dispatch = useDispatch()

    const { token } = useSelector((state) => state.user)
    const { title, description, image, content, tags, draft } = useSelector(state => state.selectedBlogSlice);    //EDIT..

    const [blogData, setBlogData] = useState({
        title: "", description: "", image: null, content: null, tags: [], draft: false
    });

    const navigate = useNavigate();
    useEffect(() => {
        if (!token) navigate("/signin")
    }, [])

    function deleteTags(index) {
        const updatedTags = blogData?.tags?.filter((tag, tagIdx) => tagIdx != index);
        setBlogData(prev => ({ ...prev, tags: updatedTags }));
    }

    function handleKeyDown(e) {
        if (e.code === "Space") {
            e.preventDefault();
            return;
        }

        if (e.code === "Enter") {
            // UPDATED: Added .trim() and safe fallback for tags array
            const value = e.target.value.trim().toLowerCase();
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

            setBlogData(prev => ({ ...prev, tags: [...currentTags, value] }));
            e.target.value = "";
        }
    }

    async function handlePost() {
        const formData = new FormData();

        formData.append("title", blogData.title)
        formData.append("description", blogData.description)
        // UPDATED: Only append image if selected so "null" string isn't sent
        if (blogData.image) {
            formData.append("image", blogData.image)
        }

        formData.append("content", JSON.stringify(blogData.content))
        formData.append("tags", JSON.stringify(blogData.tags || []))
        formData.append("draft", blogData.draft)

        // UPDATED: Added optional chaining to prevent crash when content is null
        blogData.content?.blocks?.forEach((it) => {
            if (it.type == "image" && it.data?.file?.image) {
                formData.append("images", it.data.file.image)
            }
        })

        try {
            const res = await axios.post(`${import.meta.env.VITE_BACKEND_URL}/blogs`,
                formData, {
                headers: {
                    "Content-Type": "multipart/form-data",
                    "Authorization": `Bearer ${token}`
                }
            })
            toast.success(res?.data?.message)

            navigate("/");

        } catch (error) {
            console.log(error?.response);
            toast.error(error?.response?.data?.message || "Something went wrong");
        }
    }

    async function updatePost() {
        console.log(blogData)

        let newFormData = new FormData();
        newFormData.append("title", blogData.title)
        newFormData.append("description", blogData.description)
        // UPDATED: Only append image when user selected a new File (not existing URL string)
        if (blogData.image && typeof blogData.image !== "string") {
            newFormData.append("image", blogData.image)
        }

        newFormData.append("content", JSON.stringify(blogData.content));

        newFormData.append("tags", JSON.stringify(blogData.tags || []))
        newFormData.append("draft", blogData.draft)

        let existingImages = [];
        // UPDATED: Added optional chaining to prevent crash when content is null
        blogData.content?.blocks?.forEach((it) => {
            if (it.type == "image") {
                if (it.data?.file?.image) {
                    newFormData.append("images", it.data.file.image)
                }

                else if (it.data?.file?.url) {
                    existingImages.push({
                        url: it.data.file.url,
                        imageId: it.data.file.imageId
                    })
                }
            }
        })

        for (let data of newFormData.entries()) {
            console.log(data)
        }

        console.log(existingImages)
        newFormData.append("existingImages", JSON.stringify(existingImages))

        try {
            // UPDATED: Replaced hardcoded localhost URL with VITE_BACKEND_URL
            const res = await axios.patch(`${import.meta.env.VITE_BACKEND_URL}/blogs/${id}`,
                newFormData,
                {
                    headers: {
                        "Content-Type": "multipart/form-data",
                        "Authorization": `Bearer ${token}`
                    }
                })

            toast.success(res?.data?.message);
            navigate("/");

        } catch (error) {
            // UPDATED: Added fallback error message
            toast.error(error?.response?.data?.message || "Something went wrong");
        }
    }

    const editorjsRef = useRef(null);

    async function fetchBlogById() {
        // UPDATED: Use Redux if populated, otherwise re-fetch from backend (fixes refresh on /edit/:id)
        if (title) {
            setBlogData({
                title: title || "",
                description: description || "",
                image: image || null,
                content: content || null,
                draft: draft ?? false,
                tags: tags || []
            });
            return;
        }

        try {
            const res = await axios.get(`${import.meta.env.VITE_BACKEND_URL}/blogs/${id}`);
            const fetchedBlog = res?.data?.getBlog;

            if (fetchedBlog) {
                setBlogData({
                    title: fetchedBlog.title || "",
                    description: fetchedBlog.description || "",
                    image: fetchedBlog.image || null,
                    content: fetchedBlog.content || null,
                    draft: fetchedBlog.draft ?? false,
                    tags: fetchedBlog.tags || []
                });

                // UPDATED: Load fetched content into EditorJS after refresh
                if (editorjsRef.current && fetchedBlog.content) {
                    await editorjsRef.current.isReady;
                    editorjsRef.current.render(fetchedBlog.content);
                }
            }
        } catch (error) {
            toast.error(error?.response?.data?.message || "Failed to load blog");
        }
    }

    useEffect(() => {
        if (id != undefined)
            fetchBlogById();
    }, [id]);

    useEffect(() => {
        if (!editorjsRef.current) {
            const editorjs = new EditorJS({
                holder: 'editorjs',     //you have write in the id of the element which you are using.
                placeholder: "Write Something....",

                // UPDATED: Only preload Redux content when editing an existing blog
                data: id ? content : {},

                tools: {
                    header: {
                        class: Header,
                        inlineToolbar: true,
                        config: {
                            //placeholder when we select the heading
                            placeholder: "Enter the heading",
                            levels: [2, 3, 4],  //only access to h2, h3, h4
                            defaultLevel: 3     //h3 is default
                        },
                    },

                    List: {
                        class: List,
                        inlineToolbar: true,
                    },

                    code: CodeTool,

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
                                uploadByFile: async (image) => {
                                    // console.log(image);
                                    return {
                                        success: 1,
                                        file: {
                                            url: URL.createObjectURL(image),
                                            image,
                                        },
                                    };
                                },
                            },
                        },
                    },

                },

                tunes: ['textVariant'],

                onChange: async () => {
                    const data = await editorjs.save();
                    // console.log(data);
                    setBlogData((prev) => ({ ...prev, content: data }))
                }
            });

            editorjsRef.current = editorjs;
        }

        return () => {
            if (editorjsRef.current && editorjsRef.current.destroy) {
                editorjsRef.current.destroy();
                editorjsRef.current = null;
            }
        }

    }, [])

    return (
        <div className='max-w-4xl mx-auto mt-8 mb-16 p-4 sm:p-8 flex flex-col gap-6'>
            <div className="flex flex-col gap-1">
                <p className="text-gray-500 font-semibold uppercase tracking-wider pl-1">Title</p>
                <input
                    className='w-full text-2xl sm:text-3xl font-bold text-gray-800 bg-transparent border-none focus:outline-none focus:ring-0 placeholder:text-gray-300 placeholder:font-normal'
                    value={blogData.title}
                    onChange={(e) => (setBlogData(prev => ({ ...prev, title: e.target.value })))}
                    type="text"
                    placeholder='Enter your blog title...'
                />
            </div>

            <div className="flex flex-col gap-1">
                <p className="text-gray-500 font-semibold uppercase tracking-wider pl-1">Description</p>
                <textarea
                    className='w-full h-24 resize-none bg-gray-50 border border-gray-200 rounded-lg p-3 text-gray-700 text-base focus:outline-none focus:bg-white focus:border-gray-400 focus:ring-2 focus:ring-gray-100 transition-all shadow-sm'
                    value={blogData.description}
                    onChange={(e) => (setBlogData(prev => ({ ...prev, description: e.target.value })))}
                    placeholder='Write a short description about this post...'
                />
            </div>


            <div className="flex flex-col gap-1">
                <p className="text-gray-500 font-semibold uppercase tracking-wider pl-1">Cover Image</p>
                <label htmlFor="image" className="cursor-pointer block rounded-lg overflow-hidden shadow-sm hover:shadow-md transition-shadow border-2 border-dashed border-gray-300 hover:border-gray-400">
                    {blogData.image ? (
                        <img
                            className='w-full aspect-video object-cover'
                            src={typeof (blogData.image) == "string" ? blogData.image : URL.createObjectURL(blogData.image)}
                            alt="Cover"
                        />
                    ) : (
                        <div className='w-full aspect-video flex flex-col gap-2 justify-center items-center bg-gray-100/50 hover:bg-gray-100 transition-colors'>
                            <i className="fi fi-rr-picture text-3xl text-gray-400"></i>
                            <span className="text-lg font-bold text-gray-700 tracking-wide">SELECT IMAGE</span>
                        </div>
                    )}
                </label>
                <input
                    className='hidden'
                    id='image'
                    // UPDATED: Guard against clearing image if user cancels file dialog
                    onChange={(e) => {
                        if (e.target.files[0]) {
                            setBlogData(prev => ({ ...prev, image: e.target.files[0] }));
                        }
                    }}
                    type="file"
                    accept='image/*'
                />
            </div>

            <div className='flex justify-between my-6'>
                <div className="flex flex-col gap-1 w-[40%]">
                    <p className="text-gray-500 font-semibold uppercase tracking-wider pl-1">Tags</p>
                    <input
                        type='text'
                        onKeyDown={(e) => handleKeyDown(e)}
                        placeholder='tags..'
                        className='h-16 resize-none bg-gray-50 border border-gray-100 rounded-lg p-3 focus:bg-white focus:border-gray-300 focus:ring-2 focus:ring-gray-100 transition-all shadow-sm'
                    />
                    <div className='flex justify-between mt-1 mb-2'>
                        <p className='text-xs opacity-40 tracking-tight font-semibold'>*Click enter to add tags.</p>
                        {/* UPDATED: Fallback to 0 to prevent NaN + fixed spelling of "remaining" */}
                        <p className='text-xs opacity-40 tracking-tight font-semibold'>{10 - (blogData?.tags?.length || 0)} tags remaining</p>
                    </div>
                    <div className='flex flex-wrap gap-3.5'>
                        {
                            blogData?.tags?.map((tag, index) => (
                                // UPDATED: Added missing key prop
                                <div key={index} className='flex gap-2 items-center bg-gray-300 rounded-full py-2 px-4 hover:text-white hover:bg-[#427ace]'>
                                    <p>{tag}</p>
                                    <i onClick={() => deleteTags(index)} className="cursor-pointer fi fi-rr-cross-circle mt-1"></i>
                                </div>
                            ))
                        }
                    </div>
                </div>

                <div className="flex flex-col gap-1 w-[40%]">
                    <p className="text-gray-500 font-semibold uppercase tracking-wider pl-1">Draft</p>
                    <select
                        onChange={(e) => setBlogData(prev => ({ ...prev, draft: e.target.value == "true" ? true : false }))}
                        className='h-16 resize-none bg-gray-50 border border-gray-100 rounded-lg p-3 focus:bg-white focus:border-gray-300 focus:ring-2 focus:ring-gray-100 transition-all shadow-sm'
                        name="" id=""
                        value={blogData.draft}
                    >
                        <option value="true">true</option>
                        <option value="false">false</option>
                    </select>

                </div>

            </div>

            <div className="flex flex-col gap-1 mt-2">
                <p className="text-gray-500 font-semibold uppercase tracking-wider pl-1">Content</p>
                <div
                    id='editorjs'
                    className="w-full min-h-100 text-base text-gray-800 pt-2"
                ></div>
            </div>

            <div className="flex items-center mt-4">
                {blogData.draft ?
                    <button
                        className='bg-blue-300 hover:bg-blue-400 text-blue-900 font-bold px-8 py-2.5 rounded-lg shadow-sm transition-all active:scale-95 cursor-pointer text-base'
                        // UPDATED: Added missing onClick handler for Save as Draft
                        onClick={id ? updatePost : handlePost}
                    >
                        Save as Draft
                    </button> : (id ? (
                        <button
                            className='bg-blue-300 hover:bg-blue-400 text-blue-900 font-bold px-8 py-2.5 rounded-lg shadow-sm transition-all active:scale-95 cursor-pointer text-base'
                            onClick={updatePost}
                        >
                            Update Blog
                        </button>
                    ) : (
                        <button
                            className='bg-blue-300 hover:bg-blue-400 text-blue-900 font-bold px-8 py-2.5 rounded-lg shadow-sm transition-all active:scale-95 cursor-pointer text-base'
                            onClick={handlePost}
                        >
                            POST
                        </button>
                    ))}
            </div>
        </div>
    )
}

export default AddBlog