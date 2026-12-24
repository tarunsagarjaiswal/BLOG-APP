import React from "react";
import { Link, Route, Routes } from "react-router-dom";
import "./App.css";
import AuthForm from "./pages/AuthForm";
import Navbar from "./components/Navbar";
import Home from "./components/Home";
import AddBlog from "./pages/AddBlog";
import BlogPage from "./pages/BlogPage";
import VerifyUser from "./components/VerifyUser";
import EditProfile from "./pages/EditProfile";
import ProfilePage from "./pages/ProfilePage";
import SearchBlogs from "./components/SearchBlogs";
import Setting from "./components/Setting";

function NotFound() {
  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center px-4 text-center gap-4">
      <h1 className="text-5xl font-bold text-gray-800">404</h1>
      <p className="text-gray-500">The page you are looking for does not exist.</p>
      <Link
        to="/"
        className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-2 rounded-full text-sm font-semibold transition-colors"
      >
        Back to Home
      </Link>
    </div>
  );
}

function App() {
  return (
    <div className="min-w-full min-h-screen bg-white text-gray-900">
      <Routes>
        <Route path="/" element={<Navbar />}>
          <Route index element={<Home />} />
          <Route path="/signin" element={<AuthForm type="signin" />} />
          <Route path="/signup" element={<AuthForm type="signup" />} />
          <Route path="/add-blog" element={<AddBlog />} />
          <Route path="/edit/:id" element={<AddBlog />} />
          <Route path="/blog/:id" element={<BlogPage />} />
          <Route
            path="/verify-email/:verificationToken"
            element={<VerifyUser />}
          />

          <Route path="/edit-profile" element={<EditProfile />} />
          <Route path="/search" element={<SearchBlogs />} />
          <Route path="/tag/:tag" element={<SearchBlogs />} />
          <Route path="/setting" element={<Setting />} />

          <Route path="/:username" element={<ProfilePage />} />
          <Route path="/:username/saved-blogs" element={<ProfilePage />} />
          <Route path="/:username/draft-blogs" element={<ProfilePage />} />
          <Route path="/:username/liked-blogs" element={<ProfilePage />} />

          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </div>
  );
}

export default App;