import React, { useEffect, useState } from "react";
import toast from "react-hot-toast";
import axios from "axios";
import { Link, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { login } from "../utils/userSlice";
import Input from "../components/Input";
import googleLogo from "../assets/google png.png";
import { googleAuth } from "../utils/firebase";

function AuthForm({ type }) {
  const { token } = useSelector((state) => state.user || {});
  const [userData, setUserData] = useState({
    name: "",
    email: "",
    password: "",
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const dispatch = useDispatch();
  const navigate = useNavigate();

  // Redirect already logged-in users away from Sign In / Sign Up pages
  useEffect(() => {
    if (token) {
      navigate("/");
    }
  }, [token, navigate]);

  function clearFields() {
    setUserData({
      name: "",
      email: "",
      password: "",
    });
  }

  async function handleGoogleAuth() {
    if (isSubmitting) return;

    setIsSubmitting(true);
    try {
      const googleUser = await googleAuth();

      // Stop safely if the user closed the Google popup without signing in
      if (!googleUser || !googleUser.accessToken) {
        setIsSubmitting(false);
        return;
      }

      const res = await axios.post(
        `${import.meta.env.VITE_BACKEND_URL}/google-auth`,
        {
          accessToken: googleUser.accessToken,
        }
      );

      if (res?.data?.user) {
        dispatch(login(res.data.user));
        toast.success(res?.data?.message || "Signed in with Google");
        navigate("/");
      }
    } catch (error) {
      toast.error(
        error?.response?.data?.message || "Google sign-in failed. Please try again."
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleRegister(e) {
    e.preventDefault();
    if (isSubmitting) return;

    setIsSubmitting(true);
    try {
      const res = await axios.post(
        `${import.meta.env.VITE_BACKEND_URL}/${type}`,
        userData
      );

      if (type === "signup") {
        toast.success(
          res?.data?.message || "Account created! Check your email to verify."
        );
        clearFields();
        navigate("/signin");
      } else {
        if (res?.data?.user) {
          dispatch(login(res.data.user));
          toast.success(res?.data?.message || "Logged in successfully");
          clearFields();
          navigate("/");
        } else {
          toast.error(res?.data?.message || "Unable to log in");
        }
      }
    } catch (error) {
      toast.error(
        error?.response?.data?.message || "Something went wrong. Please try again."
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="w-full px-4 py-10 sm:py-16">
      <div className="w-full max-w-sm flex flex-col items-center mx-auto p-6 sm:p-8 bg-white rounded-2xl shadow-[0_8px_30px_rgb(0,0,0,0.08)] border border-gray-100 gap-6">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-800 tracking-tight">
          {type === "signin" ? "Sign In" : "Sign Up"}
        </h1>

        <form className="w-full flex flex-col gap-4" onSubmit={handleRegister}>
          {type === "signup" && (
            <Input
              type="text"
              placeholder="Enter your name..."
              setUserData={setUserData}
              field="name"
              value={userData.name}
              icon="fi-br-user"
            />
          )}

          <Input
            type="email"
            placeholder="Enter your email..."
            setUserData={setUserData}
            field="email"
            value={userData.email}
            icon="fi-tr-envelopes"
          />

          <Input
            type="password"
            placeholder="Enter your password..."
            setUserData={setUserData}
            field="password"
            value={userData.password}
            icon="fi-rr-password"
          />

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full bg-[#489e42] hover:bg-[#3a8235] disabled:opacity-60 disabled:cursor-not-allowed text-white font-bold py-3 text-base sm:text-lg rounded-xl transition-all duration-200 active:scale-[0.98] shadow-md hover:shadow-lg cursor-pointer mt-2"
          >
            {isSubmitting
              ? "Please wait..."
              : type === "signup"
              ? "Register"
              : "Log In"}
          </button>

          <div className="flex items-center gap-3 my-1">
            <hr className="flex-1 border-gray-200" />
            <span className="text-xs uppercase text-gray-400 font-semibold">
              or
            </span>
            <hr className="flex-1 border-gray-200" />
          </div>

          <button
            type="button"
            disabled={isSubmitting}
            onClick={handleGoogleAuth}
            className="bg-gray-700 hover:bg-gray-800 disabled:opacity-60 cursor-pointer rounded-xl gap-3 flex justify-center items-center py-2.5 px-4 w-full transition-colors"
          >
            <img src={googleLogo} alt="Google" className="w-6 h-6 object-contain" />
            <span className="text-white text-base font-semibold tracking-tight">
              Continue with Google
            </span>
          </button>

          {type === "signin" ? (
            <Link
              onClick={clearFields}
              className="text-center text-sm font-medium text-gray-500 hover:text-[#489e42] hover:underline transition-all duration-200 mt-2"
              to="/signup"
            >
              Don't have an account? Sign Up
            </Link>
          ) : (
            <Link
              onClick={clearFields}
              className="text-center text-sm font-medium text-gray-500 hover:text-[#489e42] hover:underline transition-all duration-200 mt-2"
              to="/signin"
            >
              Already have an account? Sign In
            </Link>
          )}
        </form>
      </div>
    </div>
  );
}

export default AuthForm;