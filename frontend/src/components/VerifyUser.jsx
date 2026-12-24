import axios from "axios";
import React, { useEffect, useRef } from "react";
import toast from "react-hot-toast";
import { useNavigate, useParams } from "react-router-dom";

function VerifyUser() {
  const { verificationToken } = useParams();
  const navigate = useNavigate();
  const hasCalledRef = useRef(false);

  useEffect(() => {
    if (hasCalledRef.current) return;
    hasCalledRef.current = true;

    async function verifyUser() {
      try {
        const res = await axios.get(
          `${import.meta.env.VITE_BACKEND_URL}/verify-email/${verificationToken}`
        );
        toast.success(res?.data?.message || "Email verified successfully!");
      } catch (error) {
        const errorMessage =
          error?.response?.data?.message || "Invalid or expired verification link.";
        toast.error(errorMessage);
      } finally {
        navigate("/signin");
      }
    }

    verifyUser();
  }, [verificationToken, navigate]);

  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center px-4 text-center gap-4">
      <div className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
      <p className="text-lg font-medium text-gray-700">
        Verifying your email, please wait...
      </p>
    </div>
  );
}

export default VerifyUser;