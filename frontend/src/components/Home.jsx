import React from "react";
import DisplayBlogs from "./DisplayBlogs";
import usePagination from "../hooks/usePagination";
import { Link } from "react-router-dom";

function Home() {
  const { blogs, totalPages, page, setPage, loading } = usePagination({ // UPDATED: destructured totalPages & page
    path: "blogs",
    limit: 4,        // UPDATED: 4 blogs per page
    mode: "replace", // ADDED: show one page at a time
  });

  async function handleTags() {
    
  }

  return (
    <div className="w-[63%] mx-auto flex gap-10">
      <div className="w-[64%] mb-5 flex flex-col py-10 gap-10">
        {loading ? ( // ADDED: loading feedback while switching pages
          <p className="text-center text-gray-500">Loading...</p>
        ) : (
          <DisplayBlogs blogs={blogs} />
        )}

        {/* UPDATED: replaced Load more with page-wise controls */}
        {totalPages > 1 && (
          <div className="flex items-center justify-center gap-2">
            <button
              disabled={page === 1 || loading}
              onClick={() => setPage((prev) => prev - 1)}
              className="px-3 py-1 rounded-lg border cursor-pointer disabled:opacity-50"
            >
              Prev
            </button>

            {Array.from({ length: totalPages }, (_, idx) => idx + 1).map(
              (pageNum) => (
                <button
                  key={pageNum}
                  disabled={loading}
                  onClick={() => setPage(pageNum)}
                  className={`px-3 py-1 rounded-lg border cursor-pointer ${page === pageNum
                    ? "bg-blue-500 text-white font-semibold"
                    : "bg-white text-black"
                    }`}
                >
                  {pageNum}
                </button>
              )
            )}

            <button
              disabled={page === totalPages || loading}
              onClick={() => setPage((prev) => prev + 1)}
              className="px-3 py-1 rounded-lg border cursor-pointer disabled:opacity-50"
            >
              Next
            </button>
          </div>
        )}
      </div>

      <div className='w-[28%] border-l py-10 pl-8 min-h-[calc(100vh-70px)] border-black/20'>
        <div className="w-full">
          <h1 className="text-xl font-semibold mb-5">Recommended Topics</h1>
          <div className="flex flex-wrap gap-3.5">
            {
              ["React", "Node", "MERN", "Express"].map((tag, index) => (
                <Link to={`/tag/${tag}`}>
                  <div onClick={() => handleTags()} key={index} className='bg-gray-200 rounded-full py-2 px-4 cursor-pointer hover:text-white hover:bg-[#427ace]'>
                    <p on>{tag}</p>
                  </div>
                </Link>
              ))
            }
          </div>
        </div>
      </div>
    </div>
  );
}

export default Home;