import { useState } from 'react'
import './App.css'  
import { Route, Routes } from 'react-router-dom'
import AuthForm from './pages/AuthForm'
import Navbar from './components/Navbar'
import Home from './components/Home'
import AddBlog from './pages/AddBlog'
import BlogPage from './pages/BlogPage'
import VerifyUser from './components/VerifyUser'
import EditProfile from './pages/EditProfile'
import ProfilePage from './pages/ProfilePage'
import SearchBlogs from './components/SearchBlogs'

function App() { 
  return (
    <div className='min-w-full h-screen'>
      <Routes>
        <Route path='/' element={<Navbar/>}>
        <Route path='/' element={<Home/>}/>
        <Route path='/signin' element={<AuthForm type={"signin"}/>} ></Route>
        <Route path='/signup' element={<AuthForm type={"signup"}/>} ></Route>
        <Route path='/add-blog' element={<AddBlog/>}></Route>
        <Route path='/blog/:id' element={<BlogPage/>}></Route>

        <Route path='/edit/:id' element={<AddBlog edit={true}/>}></Route>
        <Route path='verify-email/:verificationToken' element={<VerifyUser/>} ></Route>
        <Route path='/:username' element={<ProfilePage/>}></Route>

        <Route path='/edit-profile' element={<EditProfile/>}></Route>
        <Route path='/search' element={<SearchBlogs/>}></Route>
        <Route path='/tag/:tag' element={<SearchBlogs/>}></Route>
        </Route>
      </Routes>
    </div>
  )
}

export default App
