import axios from 'axios';
import React, { useEffect } from 'react'
import toast from 'react-hot-toast';
import { useParams } from 'react-router-dom'

function ProfilePage() {
    const { username } = useParams();

    useEffect(() => {
        async function fetchUserDetails() {
            try {
                const res = await axios.get(`${import.meta.env.VITE_BACKEND_URL}/users/${username.split("@")[1]}`);
                console.log(res)

            } catch (error) {
                toast.error(error?.response?.data?.message || "something went wrong");
            }
        }

        fetchUserDetails();

    }, [username])

    return (
        <div>profilePage</div>
    )
}

export default ProfilePage