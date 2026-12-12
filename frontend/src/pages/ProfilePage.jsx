import axios from 'axios';
import React, { useEffect } from 'react'
import { useState } from 'react';
import toast from 'react-hot-toast';
import { Link, useParams } from 'react-router-dom'
import { handleFollowCreator, handleSaveBlog } from './BlogPage';
import formatDate from '../utils/fromatDate';
import { useSelector } from 'react-redux';

function ProfilePage() {
    const { username } = useParams();
    const [userData, setUserData] = useState();
    const { token, id: userId, profilePic, name } = useSelector((state) => state.user)

    useEffect(() => {
        async function fetchUserDetails() {
            try {
                const cleanUsername = username?.replace(/^@/, "");
                const res = await axios.get(`${import.meta.env.VITE_BACKEND_URL}/users/${cleanUsername}`);
                console.log(res?.data?.user)

                setUserData(res?.data?.user)

            } catch (error) {
                toast.error(error?.response?.data?.message || "something went wrong");
            }
        }

        fetchUserDetails();

    }, [username])

    return (
        <div className='min-w-full flex justify-center'>
            {
                userData ?
                    <div className='w-[80%] flex justify-evenly'>
                        <div className='w-[50%]'>
                            <div className='flex justify-between my-8'>
                                <p className='text-4xl font-semibold'>{userData?.name}</p>
                                <i className="cursor-pointer flex fi fi-bs-menu-dots"></i>
                            </div>

                            <div className='my-4'>
                                <p className='mb-3.5'>Home</p>
                                <div>
                                    {
                                        userData?.blog?.map(blog => (
                                            <Link key={blog._id} to={`/blog/${blog.blogId}`}><div className=' flex items-center justify-between w-full border-b-2  border-[#3323232d]'>
                                                <div className='w-[46%] flex flex-col gap-2'>
                                                    <div>
                                                        {/* <img src="" alt="" /> */}
                                                        <p>{blog.creator.name}</p>
                                                    </div>
                                                    <p className='font-bold text-3xl items-center'>{blog.title}</p>
                                                    <p className='line-clamp-2'>{blog.description}</p>
                                                    <div className='flex items-center gap-5 '>
                                                        <p>{formatDate(blog.createdAt)}</p>
                                                        <div className='flex gap-6 text-lg'>
                                                            <div className='flex items-center gap-2'>
                                                                <i className="cursor-pointer pt-1.5 fi fi-rr-social-network "></i>
                                                                <p className=''>{blog.likes.length}</p>
                                                            </div>
                                                            <div className='flex items-center gap-2'>
                                                                <i className="cursor-pointer pt-1.5 fi fi-sr-comment-alt"></i>
                                                                <p className=''>{blog.comments.length}</p>
                                                            </div>
                                                            <div onClick={(e) => {
                                                                e.preventDefault()
                                                                handleSaveBlog(blog._id, token)
                                                            }} className='cursor-pointer flex items-center gap-2'>
                                                                {blog?.totalSaves?.includes(userId) ?
                                                                    (<i className="fi fi-sr-bookmark"></i>) :
                                                                    (<i className="fi fi-rr-bookmark"></i>)
                                                                }
                                                            </div>
                                                        </div>
                                                    </div>
                                                </div>
                                                <div className='w-70 '>
                                                    <img src={`${blog.image}`} alt="" />
                                                </div>
                                            </div></Link>
                                        ))
                                    }
                                </div>
                            </div>
                        </div>
                        <div className='w-[23%] border-l pl-8 min-h-[calc(100vh-70px)] border-black/20'>
                            <div className='my-8'>
                                <div className='w-16 h-16 cursor-pointer'>
                                    <img
                                        className='rounded-full w-full h-full object-cover'
                                        src={userData?.profilePic || `https://api.dicebear.com/10.x/initials/svg?seed=${userData?.name}`}
                                        alt={userData?.name || "Profile"}
                                    />
                                </div>

                                <p className='text-lg tracking-tight font-medium'>{userData?.name}</p>
                                <p className='opacity-75'>{userData?.followers?.length ?? 0} Followers</p>
                                <p className='opacity-60 text-[.94rem] my-4'>{userData?.bio}</p>

                                {userId === userData._id ? (
                                    <Link
                                        to={`/edit-profile`}
                                        className='inline-block cursor-pointer bg-green-500 my-3 text-white py-2 px-5 rounded-full'
                                    >
                                        Edit profile
                                    </Link>
                                ) : (
                                    <button
                                        onClick={() => handleFollowCreator(userData?._id, token)}
                                        className='cursor-pointer bg-green-500 my-3 text-white py-2 px-5 rounded-full'
                                    >
                                        {userData?.followers?.includes(userId) ? "Following" : "Follow"}
                                    </button>
                                )}

                                <div className='my-6'>
                                    <h2 className='font-semibold text-lg tracking-tighter'>Following</h2>
                                    {userData?.following?.map((user) => (
                                        <div key={user._id} className='my-4 flex items-center justify-between'>
                                            <div className='flex items-center gap-2 flex-nowrap'>
                                                <div className='w-5 h-5 cursor-pointer'>
                                                    <img
                                                        className='rounded-full w-full h-full object-cover'
                                                        src={user?.profilePic || `https://api.dicebear.com/10.x/initials/svg?seed=${user?.name}`}
                                                        alt={user?.name || "User"}
                                                    />
                                                </div>
                                                <Link to={`/@${user?.username}`}>
                                                    <p className='hover:underline cursor-pointer font-semibold'>{user?.name}</p>
                                                </Link>
                                            </div>
                                            <i className='cursor-pointer flex fi fi-bs-menu-dots text-sm opacity-65'></i>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </div> :
                    <h1>Loading....</h1>
            }
        </div>
    )
}

export default ProfilePage