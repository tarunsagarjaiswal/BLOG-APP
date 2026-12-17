import React from "react";
import { useParams, useSearchParams } from "react-router-dom";
import DisplayBlogs from "./DisplayBlogs";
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
    limit: 4,        // UPDATED: 4 blogs per page
    enabled: Boolean(q || tag),
    mode: "replace", // ADDED: show one page at a time
  });

  return (
    <div className="w-[50%] mb-5 flex flex-col mx-auto py-10 gap-12">
      <h1 className="my-6 text-4xl tracking-tight text-gray-500 font-bold text-center">
        Results for <span className="text-black">{tag ? tag : q}</span>
      </h1>

      {loading ? (
        <p className="text-center text-gray-500">Loading...</p>
      ) : (
        <DisplayBlogs blogs={blogs} />
      )}

      {/* ADDED: Page-wise controls */}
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
  );
}

export default SearchBlogs;