import axios from "axios";
import { useEffect, useState } from "react";
import toast from "react-hot-toast";

function usePagination({
  path,
  queryParams = {},
  limit = 4,          // UPDATED: default 4 blogs per page
  enabled = true,
  mode = "append",    // ADDED: "append" (Load more) | "replace" (Page-wise)
}) {
  const [blogs, setBlogs] = useState([]);
  const [hasMore, setHasMore] = useState(false);
  const [totalPages, setTotalPages] = useState(0); // ADDED
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);

  const queryKey = JSON.stringify(queryParams);
  const requestKey = `${path}|${queryKey}|${limit}`;

  const [prevKey, setPrevKey] = useState(requestKey);
  if (requestKey !== prevKey) {
    setPrevKey(requestKey);
    setBlogs([]);
    setPage(1);
    setHasMore(false);
    setTotalPages(0); // ADDED
  }

  useEffect(() => {
    if (!enabled || !path) return;

    let cancelled = false;

    async function fetchBlogs() {
      setLoading(true);
      try {
        const params = { page, limit, ...JSON.parse(queryKey) };

        const res = await axios.get(
          `${import.meta.env.VITE_BACKEND_URL}/${path}`,
          { params }
        );

        if (cancelled) return;

        const fetchedBlogs = res?.data?.blogs || [];
        // UPDATED: replace list in page-wise mode, append in Load more mode
        setBlogs((prev) =>
          page === 1 || mode === "replace"
            ? fetchedBlogs
            : [...prev, ...fetchedBlogs]
        );
        setHasMore(Boolean(res?.data?.hasMore));
        setTotalPages(res?.data?.totalPages || 0); // ADDED
      } catch (error) {
        if (cancelled) return;
        if (page === 1 || mode === "replace") setBlogs([]);
        setHasMore(false);
        setTotalPages(0);
        toast.error(error?.response?.data?.message || "Something went wrong");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    fetchBlogs();

    return () => {
      cancelled = true;
    };
  }, [path, queryKey, page, limit, enabled, mode]); 

  return { blogs, hasMore, totalPages, page, setPage, loading }; // UPDATED
}

export default usePagination;