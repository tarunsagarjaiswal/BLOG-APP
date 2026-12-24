import React from "react";
import { useParams, useSearchParams } from "react-router-dom";
import DisplayBlogs from "./DisplayBlogs";
import { BlogListSkeleton } from "./Skeleton";
import usePagination from "../hooks/usePagination";

function SearchBlogs() {
  const [searchParams] = useSearchParams();
  const { tag } = useParams();
  const q = searchParams.get("q");

  const query = tag
    ? { tag: tag.toLowerCase().replaceAll(" ", "-") }
    : { search: q };

  const { blogs, totalPages, page, setPage, loading } = usePagination({
    path: "search-blogs",
    queryParams: query,
    limit: 4,
    enabled: Boolean(q || tag),
    mode: "replace",
  });

  function handlePageChange(newPage) {
    setPage(newPage);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 sm:py-10 flex flex-col gap-8">
      <h1 className="text-2xl sm:text-4xl tracking-tight text-gray-500 font-bold text-center break-words">
        Results for <span className="text-gray-900">{tag ? tag : q}</span>
      </h1>

      {loading ? (
        <BlogListSkeleton count={4} />
      ) : (
        <DisplayBlogs blogs={blogs} />
      )}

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
  );
}

export default SearchBlogs;