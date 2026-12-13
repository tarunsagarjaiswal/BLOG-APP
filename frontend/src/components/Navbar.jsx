import React, { useEffect, useRef, useState } from 'react';
import { Link, Outlet, useNavigate } from 'react-router-dom';
import logo from '/logo.svg?url';
import { useDispatch, useSelector } from 'react-redux';
import { setisOpen } from '../utils/commentSlice';
import { logout } from '../utils/userSlice';
import axios from 'axios';
import toast from 'react-hot-toast';

function Navbar() {
    const { name, token, profilePic, username } = useSelector(
        (state) => state.user || {}
    );
    const [showPopUp, setShowPopUp] = useState(false);
    const [searchQuery, setSearchQuery] = useState(null)

    const timerRef = useRef(null);
    const navigate = useNavigate();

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
    }

    useEffect(() => {
        return () => clearCloseTimer();
    }, []);

    useEffect(() => {
        if(window.location.pathname != "/search") {
            setSearchQuery(null)
        }
    }, [window.location.pathname])

    return (
        <>
            <nav className='sticky top-0 z-10 w-full h-16 bg-white/95 backdrop-blur-sm border-b border-gray-100 shadow-sm flex items-center justify-between px-4 sm:px-8'>
                <div className='flex items-center gap-6'>
                    <Link
                        onClick={() => dispatch(setisOpen(false))}
                        to='/'
                        className='hover:opacity-80 transition-opacity'
                    >
                        <img src={logo} alt='Logo' className='h-9 w-auto' />
                    </Link>

                    <div className='relative hidden sm:block'>
                        <i className='fi fi-rr-search absolute left-3 top-1/2 -translate-y-1/2 text-gray-400'></i>
                        <input
                            className='w-64 bg-gray-50 border border-gray-200 text-sm text-gray-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-400 pl-10 pr-4 py-2 rounded-full transition-all duration-200'
                            type='search'
                            placeholder='Search'
                            value={searchQuery ? searchQuery : ""}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            onKeyDown={(e) => {
                                if(e.code == "Enter") {
                                    if(searchQuery.trim())
                                    navigate(`/search?q=${searchQuery.trim()}`)
                                }
                            }}
                        />
                    </div>
                </div>

                <div className='flex items-center gap-6'>
                    <Link
                        to='/add-blog'
                        className='flex items-center gap-2 text-gray-500 hover:text-gray-900 transition-colors group'
                    >
                        <i className='fi fi-rs-drawer-alt text-lg group-hover:-translate-y-0.5 transition-transform'></i>
                        <span className='tracking-tight font-medium'>Write</span>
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
                            className='w-9 h-9 shrink-0 cursor-pointer rounded-full overflow-hidden border border-gray-200'
                        >
                            <img
                                className='w-full h-full object-cover'
                                src={
                                    profilePic ||
                                    `https://api.dicebear.com/10.x/initials/svg?seed=${name}`
                                }
                                alt={name || 'Profile'}
                            />
                        </div>
                    ) : (
                        <div className='flex items-center gap-3 tracking-tight text-sm font-medium'>
                            <Link to='/signin'>
                                <button className='cursor-pointer text-gray-600 hover:text-gray-900 px-4 py-2 transition-colors'>
                                    Sign In
                                </button>
                            </Link>

                            <Link to='/signup'>
                                <button className='cursor-pointer bg-blue-600 hover:bg-blue-700 px-5 py-2 text-white rounded-full shadow-sm hover:shadow-md transition-all active:scale-95'>
                                    Sign Up
                                </button>
                            </Link>
                        </div>
                    )}
                </div>

                {showPopUp && (
                    <div
                        onMouseEnter={clearCloseTimer}
                        onMouseLeave={closePopUp}
                        className='w-40 bg-white border border-gray-200 shadow-lg rounded-xl overflow-hidden absolute right-4 sm:right-8 top-14 text-sm text-gray-700'
                    >
                        <Link to={`/@${username}`} onClick={closePopUp}>
                            <p className='popup px-4 py-2.5 hover:bg-blue-500 cursor-pointer transition-colors'>
                                Profile
                            </p>
                        </Link>
                        <Link to='/edit-profile' onClick={closePopUp}>
                            <p className='popup px-4 py-2.5 hover:bg-blue-500 cursor-pointer transition-colors'>
                                Edit Profile
                            </p>
                        </Link>
                        <p
                            onClick={closePopUp}
                            className='popup px-4 py-2.5 hover:bg-blue-500 cursor-pointer transition-colors'
                        >
                            Settings
                        </p>
                        <p
                            onClick={handleLogout}
                            className='popup px-4 py-2.5 text-red-600 hover:bg-red-50 cursor-pointer border-t border-gray-100 transition-colors'
                        >
                            Logout
                        </p>
                    </div>
                )}
            </nav>
            <Outlet />
        </>
    );
}

export default Navbar;