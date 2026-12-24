# Full-Stack MERN Blog Application

A responsive full-stack blogging platform built with the **MERN stack** (MongoDB, Express.js, React, Node.js), featuring a rich-text block editor, nested comments, JWT & Google authentication, bookmarks, and Cloudinary media uploads.

## Live Demo
- **Frontend (Vercel):** [https://blog-app-sandy-five.vercel.app](https://your-vercel-url.vercel.app)
- **Backend API (Render):** [https://blog-app-yi4r.onrender.com](https://blog-app-yi4r.onrender.com)

> **Note:** The backend is hosted on Render's free tier, so the first request after inactivity may take 30–50 seconds to wake up.

---

## Features
- **Authentication & Verification:** Email/password signup with Nodemailer email verification, bcrypt password hashing, JWT auth, and Firebase Google Sign-In.
- **Rich Text Editor:** Create and edit blogs using **Editor.js** (headings, lists, inline images, markers, underlines, embeds, and raw HTML) with draft support.
- **Media Management:** Cover images, inline blog images, and profile avatars uploaded via Multer and stored/cleaned up on **Cloudinary**.
- **Social Interactions:** Like blogs, bookmark/save posts, follow/unfollow creators, and toggle public/private visibility for liked and saved blogs.
- **Nested Comments:** Add, edit, delete, like, and reply to comments recursively at any depth.
- **Discovery & Pagination:** Page-wise pagination, real-time keyword search, and tag-based filtering.
- **Responsive UI:** Mobile-friendly layout with Tailwind CSS and skeleton loading states.

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React, Vite, Tailwind CSS, Redux Toolkit, React Router, Axios, Editor.js, Firebase Auth, React Hot Toast |
| **Backend** | Node.js, Express.js, MongoDB, Mongoose, JWT, bcrypt, Multer, Nodemailer, Firebase Admin SDK |
| **Media & Hosting** | Cloudinary, MongoDB Atlas, Vercel (Frontend), Render (Backend) |

---

## Project Structure

```text
BLOG-APP/
├── backend/
│   ├── config/          # MongoDB & Cloudinary setup
│   ├── controllers/     # Blog, Comment, and User business logic
│   ├── middlewares/     # JWT auth verification
│   ├── models/          # Mongoose schemas (User, Blog, Comment)
│   ├── routes/          # Express API routes (/api/v1)
│   ├── utils/           # JWT, Multer, Nodemailer, Cloudinary helpers
│   └── server.js        # App entry point
└── frontend/
    ├── src/
    │   ├── components/  # Navbar, Home, DisplayBlogs, Comment, Search, Skeleton, Setting
    │   ├── hooks/       # Custom usePagination hook
    │   ├── pages/       # BlogPage, AddBlog, AuthForm, ProfilePage, EditProfile
    │   └── utils/       # Redux store & slices, Firebase config, date formatter
    └── vercel.json      # SPA routing rewrites for Vercel
```

---

## Local Setup

### 1. Clone the repository
```bash
git clone [https://github.com/tarunsagarjaiswal/BLOG-APP.git](https://github.com/tarunsagarjaiswal/BLOG-APP.git)
cd BLOG-APP
```

### 2. Backend setup
```bash
cd backend
npm install
```

Create a `.env` file inside `backend/` with the following keys:
```env
PORT=3000
DB_URI=your_mongodb_connection_string
FRONTEND_URL=http://localhost:5173
JWT_SECRET_KEY=your_jwt_secret

CLOUD_NAME=your_cloudinary_cloud_name
CLOUDINARY_API_KEY=your_cloudinary_api_key
CLOUDINARY_API_SECRET=your_cloudinary_api_secret

EMAIL_USER=your_gmail_address
EMAIL_PASS=your_gmail_app_password

FIREBASE_TYPE=service_account
FIREBASE_PROJECT_ID=your_firebase_project_id
FIREBASE_PRIVATE_KEY_ID=your_private_key_id
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"
FIREBASE_CLIENT_EMAIL=your_client_email
FIREBASE_CLIENT_ID=your_client_id
FIREBASE_AUTH_URI=[https://accounts.google.com/o/oauth2/auth](https://accounts.google.com/o/oauth2/auth)
FIREBASE_TOKEN_URI=[https://oauth2.googleapis.com/token](https://oauth2.googleapis.com/token)
FIREBASE_AUTH_PROVIDER_X509_CERT_URL=[https://www.googleapis.com/oauth2/v1/certs](https://www.googleapis.com/oauth2/v1/certs)
FIREBASE_CLIENT_X509_CERT_URL=your_cert_url
FIREBASE_UNIVERSE_DOMAIN=googleapis.com
```

Start the backend server:
```bash
npm run dev
```

### 3. Frontend setup
Open a new terminal:
```bash
cd frontend
npm install
```

Create a `.env` file inside `frontend/`:
```env
VITE_BACKEND_URL=http://localhost:3000/api/v1
VITE_APIKEY=your_firebase_api_key
VITE_AUTHDOMAIN=your_firebase_auth_domain
VITE_PROJECTID=your_firebase_project_id
VITE_STORAGEBUCKET=your_firebase_storage_bucket
VITE_MESSAGINGSENDERID=your_messaging_sender_id
VITE_APPID=your_firebase_app_id
```

Start the frontend dev server:
```bash
npm run dev
```

---

## Key API Endpoints (`/api/v1`)

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `POST` | `/signup`, `/signin`, `/google-auth` | User registration, login, and Google auth |
| `GET` | `/verify-email/:verificationToken` | Verify user email address |
| `GET` | `/blogs`, `/blogs/:blogId` | Fetch paginated blogs or a single blog |
| `POST` / `PATCH` / `DELETE` | `/blogs`, `/blogs/:id` | Create, update, or delete a blog |
| `POST` / `PATCH` | `/blogs/like/:id`, `/save-blog/:id` | Like or bookmark a blog |
| `POST` / `PATCH` / `DELETE` | `/blogs/comment/:id`, `/comment/:parentCommentId/:id` | Add, edit, delete, like, or reply to comments |
| `GET` | `/search-blogs` | Search blogs by keyword or tag |
| `GET` / `PATCH` | `/users/:username`, `/users/:id`, `/follow/:id` | Fetch/update profile and follow/unfollow users |

---

## Author
**Tarun Sagar Jaiswal** — [GitHub](https://github.com/tarunsagarjaiswal)