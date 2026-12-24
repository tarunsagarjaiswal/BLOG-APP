import React from "react";
import { Link } from "react-router-dom";
import DisplayBlogs from "./DisplayBlogs";
import { BlogListSkeleton } from "./Skeleton";
import usePagination from "../hooks/usePagination";

const RECOMMENDED_TOPICS = ["React", "Node", "MERN", "Express", "JavaScript", "MongoDB"];

function Home() {
  const { blogs, totalPages, page, setPage, loading } = usePagination({
    path: "blogs",
    limit: 4,
    mode: "replace",
  });

  function handlePageChange(newPage) {
    setPage(newPage);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col lg:flex-row gap-8 lg:gap-10">
      {/* Main Blog Feed */}
      <div className="w-full lg:w-[68%] py-6 sm:py-10 flex flex-col gap-8">
        {loading ? (
          <BlogListSkeleton count={4} />
        ) : (
          <DisplayBlogs blogs={blogs} />
        )}

        {/* Pagination Controls */}
        {totalPages > 1 && (
          <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
            <button
              disabled={page === 1 || loading}
              onClick={() => handlePageChange(page - 1)}
              className="px-3.5 py-1.5 text-sm rounded-lg border border-gray-300 hover:bg-gray-50 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            >
              Prev
            </button>

            {Array.from({ length: totalPages }, (_, idx) => idx + 1).map(
              (pageNum) => (
                <button
                  key={pageNum}
                  disabled={loading}
                  onClick={() => handlePageChange(pageNum)}
                  className={`px-3.5 py-1.5 text-sm rounded-lg border cursor-pointer transition-colors ${
                    page === pageNum
                      ? "bg-blue-600 text-white border-blue-600 font-semibold"
                      : "bg-white text-gray-700 border-gray-300 hover:bg-gray-50"
                  }`}
                >
                  {pageNum}
                </button>
              )
            )}

            <button
              disabled={page === totalPages || loading}
              onClick={() => handlePageChange(page + 1)}
              className="px-3.5 py-1.5 text-sm rounded-lg border border-gray-300 hover:bg-gray-50 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            >
              Next
            </button>
          </div>
        )}
      </div>

      {/* Sidebar: Recommended Topics */}
      <aside className="w-full lg:w-[32%] border-t lg:border-t-0 lg:border-l border-gray-200 py-8 lg:py-10 lg:pl-8 lg:min-h-[calc(100vh-64px)]">
        <div className="lg:sticky lg:top-24">
          <h2 className="text-lg sm:text-xl font-semibold text-gray-900 mb-4">
            Recommended Topics
          </h2>

          <div className="flex flex-wrap gap-2.5">
            {RECOMMENDED_TOPICS.map((tag) => (
              <Link key={tag} to={`/tag/${tag}`}>
                <span className="inline-block bg-gray-100 text-gray-700 text-sm font-medium rounded-full py-2 px-4 cursor-pointer hover:text-white hover:bg-blue-600 transition-colors">
                  {tag}
                </span>
              </Link>
            ))}
          </div>
        </div>
      </aside>
    </div>
  );
}

export default Home;