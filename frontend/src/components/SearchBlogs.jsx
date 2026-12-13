import axios from 'axios';
import React, { useEffect, useState } from 'react'
import toast from 'react-hot-toast';
import { useSearchParams } from 'react-router-dom'
import DisplayBlogs from './DisplayBlogs';

function SearchBlogs() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [blogs, setBlogs] = useState([]);
  const q = searchParams.get("q");

  useEffect(() => {
    if (q) {
      async function fetchSearchBlog() {
        try {
          const res = await axios.get(`${import.meta.env.VITE_BACKEND_URL}/search-blogs?search=${q}`);
          setBlogs(res?.data?.blog || []); 

        } catch (error) {
          setBlogs([]); 
          toast.error(error?.response?.data?.message || "something went wrong");
        }
      }

      fetchSearchBlog();
    }
  }, [q])

  return (
    <div className='w-[50%] mb-5 flex flex-col mx-auto py-10 gap-12'>
      <h1 className='my-6 text-4xl tracking-tight text-gray-500 font-bold text-center'>Results for <span className='text-black'>{q}</span></h1>
      <DisplayBlogs blogs={blogs} />
    </div>
  )
}

export default SearchBlogs