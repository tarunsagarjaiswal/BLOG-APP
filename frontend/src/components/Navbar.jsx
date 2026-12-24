import React, { useEffect, useRef, useState } from "react";
import { Link, Outlet, useLocation, useNavigate } from "react-router-dom";
import logo from "/logo.svg?url";
import { useDispatch, useSelector } from "react-redux";
import { setisOpen } from "../utils/commentSlice";
import { logout } from "../utils/userSlice";

function Navbar() {
  const { name, token, profilePic, username } = useSelector(
    (state) => state.user || {}
  );

  const [showPopUp, setShowPopUp] = useState(false);
  const [showMobileSearch, setShowMobileSearch] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  const timerRef = useRef(null);
  const navigate = useNavigate();
  const location = useLocation();
  const dispatch = useDispatch();

  function clearCloseTimer() {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }

  function startCloseTimer() {
    clearCloseTimer();
    timerRef.current = setTimeout(() => {
      setShowPopUp(false);
    }, 1000);
  }

  function closePopUp() {
    clearCloseTimer();
    setShowPopUp(false);
  }

  function handleLogout() {
    dispatch(logout());
    closePopUp();
    navigate("/");
  }

  function handleSearchSubmit(e) {
    if (e.key === "Enter") {
      const trimmed = searchQuery.trim();
      if (trimmed) {
        navigate(`/search?q=${encodeURIComponent(trimmed)}`);
        setShowMobileSearch(false);
      }
    }
  }

  useEffect(() => {
    return () => clearCloseTimer();
  }, []);

  // Clear search input whenever user leaves the /search page
  useEffect(() => {
    if (location.pathname !== "/search") {
      setSearchQuery("");
    }
    setShowPopUp(false);
  }, [location.pathname]);

  return (
    <>
      <nav className="sticky top-0 z-20 w-full bg-white/95 backdrop-blur-sm border-b border-gray-100 shadow-sm">
        <div className="max-w-7xl mx-auto h-16 flex items-center justify-between px-4 sm:px-8 relative">
          {/* Left: Logo + Desktop Search */}
          <div className="flex items-center gap-4 sm:gap-6">
            <Link
              onClick={() => dispatch(setisOpen(false))}
              to="/"
              className="hover:opacity-80 transition-opacity shrink-0"
            >
              <img src={logo} alt="Logo" className="h-8 sm:h-9 w-auto" />
            </Link>

            <div className="relative hidden sm:block">
              <i className="fi fi-rr-search absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"></i>
              <input
                className="w-56 md:w-72 bg-gray-50 border border-gray-200 text-sm text-gray-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-400 pl-10 pr-4 py-2 rounded-full transition-all duration-200"
                type="search"
                placeholder="Search blogs..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={handleSearchSubmit}
              />
            </div>
          </div>

          {/* Right: Mobile Search Icon + Write + Auth/Avatar */}
          <div className="flex items-center gap-3 sm:gap-6">
            {/* Mobile search toggle button */}
            <button
              type="button"
              onClick={() => setShowMobileSearch((prev) => !prev)}
              aria-label="Toggle search"
              className="sm:hidden p-2 text-gray-500 hover:text-gray-900 cursor-pointer"
            >
              <i className="fi fi-rr-search text-lg"></i>
            </button>

            <Link
              to="/add-blog"
              className="flex items-center gap-1.5 text-gray-500 hover:text-gray-900 transition-colors group"
            >
              <i className="fi fi-rs-drawer-alt text-lg group-hover:-translate-y-0.5 transition-transform"></i>
              <span className="hidden xs:inline sm:inline tracking-tight font-medium text-sm sm:text-base">
                Write
              </span>
            </Link>

            {token ? (
              <div
                onClick={() => {
                  clearCloseTimer();
                  setShowPopUp((prev) => !prev);
                }}
                onMouseEnter={clearCloseTimer}
                onMouseLeave={() => {
                  if (showPopUp) startCloseTimer();
                }}
                className="w-9 h-9 shrink-0 cursor-pointer rounded-full overflow-hidden border border-gray-200"
              >
                <img
                  className="w-full h-full object-cover"
                  src={
                    profilePic ||
                    `https://api.dicebear.com/10.x/initials/svg?seed=${encodeURIComponent(
                      name || "User"
                    )}`
                  }
                  alt={name || "Profile"}
                />
              </div>
            ) : (
              <div className="flex items-center gap-2 sm:gap-3 tracking-tight text-sm font-medium">
                <Link to="/signin">
                  <button className="cursor-pointer text-gray-600 hover:text-gray-900 px-3 sm:px-4 py-2 transition-colors">
                    Sign In
                  </button>
                </Link>

                <Link to="/signup">
                  <button className="cursor-pointer bg-blue-600 hover:bg-blue-700 px-4 sm:px-5 py-2 text-white rounded-full shadow-sm hover:shadow-md transition-all active:scale-95">
                    Sign Up
                  </button>
                </Link>
              </div>
            )}
          </div>

          {/* Profile Dropdown Menu */}
          {showPopUp && (
            <div
              onMouseEnter={clearCloseTimer}
              onMouseLeave={closePopUp}
              className="w-44 bg-white border border-gray-200 shadow-lg rounded-xl overflow-hidden absolute right-4 sm:right-8 top-14 text-sm text-gray-700 z-30"
            >
              <Link to={`/@${username}`} onClick={closePopUp}>
                <p className="popup px-4 py-2.5 transition-colors">Profile</p>
              </Link>
              <Link to="/edit-profile" onClick={closePopUp}>
                <p className="popup px-4 py-2.5 transition-colors">
                  Edit Profile
                </p>
              </Link>
              <Link to="/setting" onClick={closePopUp}>
                <p className="popup px-4 py-2.5 transition-colors">Settings</p>
              </Link>
              <p
                onClick={handleLogout}
                className="px-4 py-2.5 text-red-600 hover:bg-red-50 cursor-pointer border-t border-gray-100 transition-colors"
              >
                Logout
              </p>
            </div>
          )}
        </div>

        {/* Expandable Search Bar for Mobile Screens */}
        {showMobileSearch && (
          <div className="sm:hidden px-4 pb-3 bg-white border-t border-gray-100">
            <div className="relative mt-2">
              <i className="fi fi-rr-search absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"></i>
              <input
                autoFocus
                className="w-full bg-gray-50 border border-gray-200 text-sm text-gray-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-400 pl-10 pr-4 py-2 rounded-full"
                type="search"
                placeholder="Search blogs..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={handleSearchSubmit}
              />
            </div>
          </div>
        )}
      </nav>

      <Outlet />
    </>
  );
}

export default Navbar;