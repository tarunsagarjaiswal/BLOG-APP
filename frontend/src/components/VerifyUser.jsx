import axios from 'axios';
import React, { useEffect } from 'react'
import toast from 'react-hot-toast';
import { useNavigate, useParams } from 'react-router-dom'

function VerifyUser() {
    const { verificationToken } = useParams();
    const navigate = useNavigate();

    useEffect(() => {
        async function verifyUser() {
            try {
                const res = await axios.get(`${import.meta.env.VITE_BACKEND_URL}/verify-email/${verificationToken}`)
                toast.success(res?.data?.message || "Verification successful!");
            } catch (error) {
                console.log(error.response)
                const errorMessage = error?.response?.data?.message || "Network error or invalid endpoint.";
                toast.error(errorMessage);
                console.error("Full error:", error); 
            }   finally {
                navigate("/signin");
            }
        }
        verifyUser();
    }, [verificationToken])

    return (
        <div>Verifying your email...</div>
    )
}

export default VerifyUser