import axios from 'axios';
import React from 'react'
import { useEffect } from 'react';
import { useState } from 'react'
import { Link } from 'react-router-dom';
import formatDate from '../utils/fromatDate';
import { useDispatch, useSelector } from 'react-redux';
import { handleSaveBlog } from '../pages/BlogPage';
import DisplayBlogs from './DisplayBlogs';

function Home() {
    const [blogs, setBlogs] = useState([]);
    const { token, id: userId } = useSelector((state) => state.user)


    async function fetchBlog() {
        const res = await axios.get(`http://localhost:3000/api/v1/blogs`)
        console.log(res?.data?.getBlogs);
        setBlogs(res?.data?.getBlogs)
    }

    useEffect(() => {
        fetchBlog();
    }, [])

    return (
        <div className='w-[50%] mb-5 flex flex-col mx-auto py-10 gap-12'>
            <DisplayBlogs blogs={blogs}/>
        </div>
    )
}

export default Home