import React from 'react'
import { Link } from 'react-router-dom'
import formatDate from '../utils/fromatDate'
import { handleSaveBlog } from '../pages/BlogPage'
import { useSelector } from 'react-redux'

function DisplayBlogs({ blogs }) {
    const { token, id: userId } = useSelector((state) => state.user)

    return (
        <div>
            {
                blogs?.map(blog => (
                    <Link key={blog._id} to={`blog/${blog.blogId}`}><div className=' flex items-center justify-between w-full border-b-2  border-[#3323232d]'>
                        <div className='w-[40%] flex flex-col gap-2 my-10'>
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
                        <div className='w-65'>
                            <img src={`${blog.image}`} alt="" />
                        </div>
                    </div></Link>
                ))
            }
        </div>
    )
}

export default DisplayBlogs 