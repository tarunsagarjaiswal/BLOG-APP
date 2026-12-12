import axios from 'axios';
import React, { useEffect, useState } from 'react'
import toast from 'react-hot-toast';
import { useDispatch, useSelector } from 'react-redux'
import { login } from '../utils/userSlice';

function EditProfile() {
    const { token, id: userId, name, username, profilePic, bio, email } = useSelector(state => state.user)
    const dispatch = useDispatch();

    const [isButtonDisabled, setIsButtonDisabled] = useState(false);
    const [userData, setUserData] = useState({
        name: name,
        username: username,
        profilePic: profilePic,
        bio: bio,
    })

    const [initialData, setInitialData] = useState({
        name,
        username,
        profilePic,
        bio,
    })

    function handleChange(e) {
        const { name, value, files } = e.target;
        setIsButtonDisabled(prev => prev = true)
        if (files) {
            setUserData((prev) => ({ ...prev, [name]: files[0] }))
            return;
        }

        setUserData((prev) => ({ ...prev, [name]: value }))
        console.log(userData)
    }

    async function handleUpdateProfile() {
        const formData = new FormData();

        formData.append("name", userData.name)
        formData.append("username", userData.username)
        if (userData.profilePic) {
            formData.append("profilePic", userData.profilePic)
        }
        formData.append("bio", userData.bio)

        try {
            const res = await axios.patch(`${import.meta.env.VITE_BACKEND_URL}/users/${userId}`,
                formData, {
                headers: {
                    "Content-Type": "multipart/form-data",
                    "Authorization": `Bearer ${token}`
                }
            })
            toast.success(res?.data?.message)
            dispatch(login({...res?.data?.user, email, id : userId, token}))

        } catch (error) {
            console.log(error?.response);
            toast.error(error?.response?.data?.message || "Something went wrong");
        }
    }

    useEffect(() => {
        if (userData) {
            const isEqual = JSON.stringify(userData) === JSON.stringify(initialData)
            setIsButtonDisabled(!isEqual);
        }
    }, [userData, initialData]);
    return (
        <div className='w-full'>
            <div className='w-[30%] border mx-auto'>
                <h1 className='text-center'>EDIT PROFILE</h1>

                <div className='max-w-4xl mx-auto mt-6 mb-12 p-2 sm:p-6 flex flex-col gap-4'>

                    <div className="flex flex-col gap-1">
                        <p className="text-gray-500 font-semibold uppercase tracking-wider pl-1">Photo</p>
                        <label htmlFor="image" className="cursor-pointer block rounded-full overflow-hidden shadow-sm hover:shadow-md transition-shadow border-2 border-dashed border-gray-300 hover:border-gray-400">
                            {
                                userData?.profilePic ? (
                                    <img
                                        className='w-full aspect-square object-cover'
                                        src={typeof (userData?.profilePic) == "string" ? userData?.profilePic : URL.createObjectURL(userData?.profilePic)}
                                        alt="Cover"
                                    />
                                ) :
                                    (
                                        <div className='w-full aspect-square flex flex-col gap-2 justify-center items-center bg-gray-100/50 hover:bg-gray-100 transition-colors'>
                                            <i className="fi fi-rr-picture text-3xl text-gray-400"></i>
                                            <span className="text-lg font-bold text-gray-700 tracking-wide">SELECT IMAGE</span>
                                        </div>
                                    )
                            }
                        </label>
                        <input
                            className='hidden'
                            id='image'
                            onChange={handleChange}
                            name='profilePic'
                            type="file"
                            accept='image/*'
                        />
                    </div>

                    <div className="flex flex-col gap-1">
                        <p className="text-gray-500 font-semibold uppercase tracking-wider pl-1">name</p>
                        <input
                            name='name'
                            className='w-full text-xl sm:text-2xl font-bold text-gray-800 bg-transparent border-none focus:outline-none focus:ring-0 placeholder:text-gray-300 placeholder:font-normal'
                            defaultValue={userData?.name}
                            onChange={handleChange}
                            type="text"
                            placeholder='name'
                        />
                    </div>

                    <div className="flex flex-col gap-1">
                        <p className="text-gray-500 font-semibold uppercase tracking-wider pl-1">username</p>
                        <input
                            name='username'
                            className='w-full text-xl sm:text-2xl font-bold text-gray-800 bg-transparent border-none focus:outline-none focus:ring-0 placeholder:text-gray-300 placeholder:font-normal'
                            defaultValue={userData?.username}
                            onChange={handleChange}
                            type="text"
                            placeholder='username'
                        />
                    </div>

                    <div className="flex flex-col gap-1">
                        <p className="text-gray-500 font-semibold uppercase tracking-wider pl-1">Bio</p>
                        <textarea
                            name='bio'
                            className='w-full h-24 resize-none bg-gray-50 border border-gray-200 rounded-lg p-3 text-gray-700 text-base focus:outline-none focus:bg-white focus:border-gray-400 focus:ring-2 focus:ring-gray-100 transition-all shadow-sm'
                            defaultValue={userData?.bio}
                            onChange={handleChange}
                            placeholder='bio'
                        />
                    </div>

                    {
                        isButtonDisabled
                            ?
                            <button onClick={handleUpdateProfile} className='cursor-pointer bg-green-500 px-2 py-3 w-[30%] rounded-full'>Update</button>
                            :
                            <button disabled={true} className='bg-green-200 px-2 py-3 w-[30%] rounded-full'>Update</button>
                    }
                </div>

            </div>
        </div>
    )
}

export default EditProfile