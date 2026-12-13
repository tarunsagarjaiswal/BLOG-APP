import axios from 'axios';
import React, { useEffect, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { useDispatch, useSelector } from 'react-redux';
import { login } from '../utils/userSlice';

function EditProfile() {
    const { token, id: userId, name, username, profilePic, bio, email } = useSelector(
        (state) => state.user || {}
    );
    const dispatch = useDispatch();
    const fileInputRef = useRef(null);

    const [isUpdating, setIsUpdating] = useState(false);
    const [userData, setUserData] = useState({
        name: name || '',
        username: username || '',
        profilePic: profilePic || null,
        bio: bio || '',
    });

    const [initialData, setInitialData] = useState({
        name: name || '',
        username: username || '',
        profilePic: profilePic || null,
        bio: bio || '',
    });

    const [preview, setPreview] = useState(profilePic || null);

    useEffect(() => {
        if (!userData.profilePic) {
            setPreview(null);
            return;
        }
        if (typeof userData.profilePic === 'string') {
            setPreview(userData.profilePic);
            return;
        }
        const objectUrl = URL.createObjectURL(userData.profilePic);
        setPreview(objectUrl);
        return () => URL.revokeObjectURL(objectUrl);
    }, [userData.profilePic]);

    const hasChanges =
        userData.name !== initialData.name ||
        userData.username !== initialData.username ||
        userData.bio !== initialData.bio ||
        userData.profilePic !== initialData.profilePic;

    const isButtonDisabled = !hasChanges || isUpdating;

    function handleChange(e) {
        const { name, value, files } = e.target;
        if (files) {
            if (files[0]) {
                setUserData((prev) => ({ ...prev, [name]: files[0] }));
            }
            return;
        }
        setUserData((prev) => ({ ...prev, [name]: value }));
    }

    function handleRemoveImage() {
        setUserData((prev) => ({ ...prev, profilePic: null }));
        if (fileInputRef.current) {
            fileInputRef.current.value = '';
        }
    }

    async function handleUpdateProfile(e) {
        e.preventDefault();
        if (isButtonDisabled) return;

        setIsUpdating(true);
        const formData = new FormData();
        formData.append('name', userData.name.trim());
        formData.append('username', userData.username.trim());
        formData.append('bio', userData.bio ?? '');
        if (userData.profilePic) {
            formData.append('profilePic', userData.profilePic);
        }

        try {
            const res = await axios.patch(
                `${import.meta.env.VITE_BACKEND_URL}/users/${userId}`,
                formData,
                {
                    headers: {
                        'Content-Type': 'multipart/form-data',
                        Authorization: `Bearer ${token}`,
                    },
                }
            );

            const updated = {
                name: res?.data?.user?.name || '',
                username: res?.data?.user?.username || '',
                profilePic: res?.data?.user?.profilePic || null,
                bio: res?.data?.user?.bio || '',
            };

            setUserData(updated);
            setInitialData(updated);
            dispatch(login({ ...res?.data?.user, email, id: userId, token }));
            toast.success(res?.data?.message || 'Profile updated');
        } catch (error) {
            console.log(error?.response);
            toast.error(error?.response?.data?.message || 'Something went wrong');
        } finally {
            setIsUpdating(false);
        }
    }

    return (
        <div className='w-full px-4 py-8'>
            <div className='w-full max-w-md mx-auto bg-white border border-gray-200 rounded-2xl shadow-sm p-6 sm:p-8'>
                <h1 className='text-center text-2xl font-bold tracking-tight text-gray-800'>
                    Edit Profile
                </h1>

                <form onSubmit={handleUpdateProfile} className='mt-6 flex flex-col gap-5'>
                    <div className='flex flex-col items-center gap-3'>
                        <p className='self-start text-xs text-gray-500 font-semibold uppercase tracking-wider pl-1'>
                            Photo
                        </p>

                        <label
                            htmlFor='image'
                            className='w-36 h-36 cursor-pointer block rounded-full overflow-hidden shadow-sm hover:shadow-md transition-shadow border-2 border-dashed border-gray-300 hover:border-gray-400'
                        >
                            {preview ? (
                                <img
                                    className='w-full h-full object-cover'
                                    src={preview}
                                    alt='Profile'
                                />
                            ) : (
                                <div className='w-full h-full flex flex-col gap-1.5 justify-center items-center bg-gray-50 hover:bg-gray-100 transition-colors'>
                                    <i className='fi fi-rr-picture text-2xl text-gray-400'></i>
                                    <span className='text-xs font-semibold text-gray-600 tracking-wide'>
                                        SELECT IMAGE
                                    </span>
                                </div>
                            )}
                        </label>

                        {userData.profilePic && (
                            <button
                                type='button'
                                onClick={handleRemoveImage}
                                className='cursor-pointer bg-red-500 hover:bg-red-600 text-white text-xs font-medium px-4 py-1.5 rounded-full transition-colors'
                            >
                                Remove Photo
                            </button>
                        )}

                        <input
                            ref={fileInputRef}
                            className='hidden'
                            id='image'
                            onChange={handleChange}
                            name='profilePic'
                            type='file'
                            accept='image/*'
                        />
                    </div>

                    <div className='flex flex-col gap-1.5'>
                        <label
                            htmlFor='name'
                            className='text-xs text-gray-500 font-semibold uppercase tracking-wider pl-1'
                        >
                            Name
                        </label>
                        <input
                            id='name'
                            name='name'
                            className='w-full bg-gray-50 border border-gray-200 rounded-lg px-3.5 py-2.5 text-base font-medium text-gray-800 focus:outline-none focus:bg-white focus:border-gray-400 focus:ring-2 focus:ring-gray-100 placeholder:text-gray-400 transition-all'
                            value={userData.name}
                            onChange={handleChange}
                            type='text'
                            placeholder='Your name'
                        />
                    </div>

                    <div className='flex flex-col gap-1.5'>
                        <label
                            htmlFor='username'
                            className='text-xs text-gray-500 font-semibold uppercase tracking-wider pl-1'
                        >
                            Username
                        </label>
                        <input
                            id='username'
                            name='username'
                            className='w-full bg-gray-50 border border-gray-200 rounded-lg px-3.5 py-2.5 text-base font-medium text-gray-800 focus:outline-none focus:bg-white focus:border-gray-400 focus:ring-2 focus:ring-gray-100 placeholder:text-gray-400 transition-all'
                            value={userData.username}
                            onChange={handleChange}
                            type='text'
                            placeholder='username'
                        />
                    </div>

                    <div className='flex flex-col gap-1.5'>
                        <label
                            htmlFor='bio'
                            className='text-xs text-gray-500 font-semibold uppercase tracking-wider pl-1'
                        >
                            Bio
                        </label>
                        <textarea
                            id='bio'
                            name='bio'
                            className='w-full h-24 resize-none bg-gray-50 border border-gray-200 rounded-lg p-3.5 text-gray-700 text-sm focus:outline-none focus:bg-white focus:border-gray-400 focus:ring-2 focus:ring-gray-100 placeholder:text-gray-400 transition-all'
                            value={userData.bio}
                            onChange={handleChange}
                            placeholder='Tell people about yourself...'
                        />
                    </div>

                    {/* Submit */}
                    <button
                        type='submit'
                        disabled={isButtonDisabled}
                        className={`mt-2 w-full py-2.5 px-6 rounded-full font-semibold text-sm text-white transition-all ${
                            isButtonDisabled
                                ? 'bg-green-300 cursor-not-allowed'
                                : 'bg-green-500 hover:bg-green-600 cursor-pointer shadow-sm active:scale-[0.99]'
                        }`}
                    >
                        {isUpdating ? 'Updating...' : 'Update Profile'}
                    </button>
                </form>
            </div>
        </div>
    );
}

export default EditProfile;