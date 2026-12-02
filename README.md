# Smart Classroom Management System (SCMS)

A full-stack **MERN** (MongoDB, Express.js, React.js, Node.js) web application for managing everyday academic and classroom workflows across **Administrators**, **Teachers**, and **Students**.

---

## Features

### Authentication & Role-Based Access
- JWT-based authentication (`7d` expiry) with `bcryptjs` password hashing.
- Three user roles: **Admin**, **Teacher**, and **Student**.
- Teacher accounts require **Admin approval** (`isApproved`) before logging in.

### Admin Capabilities
- **User Management:** View users, approve pending teacher accounts, and delete users.
- **Course & Classroom Management:** Create, edit, and delete courses and classrooms; enroll/unenroll students in courses.
- **Timetable Scheduling:** Weekly timetable management with automatic **clash detection** (prevents overlapping classroom, teacher, or course slots) and room capacity validation.
- **Announcements:** Post general or course-specific announcements.

### Teacher Capabilities
- **Attendance Marking & Reports:** Mark `Present`/`Absent` for scheduled sessions (blocks future dates and duplicate sessions) and view course attendance records.
- **Study Material Management:** Upload (`PDF`, `DOCX`, `PPTX`, images up to `10 MB`) and delete course study materials.
- **Assignments & Grading:** Create assignments with due dates, download student submissions, and enter marks + feedback.
- **Examination Results:** Enter per-student marks for exams and publish results.
- **Extra Classroom Booking:** Book available classrooms for extra classes with clash and capacity checks.
- **Announcements:** Post announcements for assigned courses.

### Student Capabilities
- **Dashboard & Low-Attendance Alerts:** View enrolled courses, recent announcements, and automatic **Low Attendance Alerts** when course attendance falls below **75%**.
- **Timetable & Attendance:** View weekly timetable and session-wise attendance percentage (`(sessions present / sessions held) × 100`).
- **Study Materials & Announcements:** Browse/download course materials and view relevant announcements.
- **Assignments & Results:** Submit assignment files (with late-submission flagging), view grades, and check published examination results.

### UI & Theme
- Responsive React interface with collapsible sidebar navigation.
- **Light & Dark Mode** toggle persisted in `localStorage`.

---

## Tech Stack

- **Frontend:** React 18, Vite, React Router v6, Axios, CSS Custom Properties
- **Backend:** Node.js, Express.js, Mongoose, `express-validator`, `jsonwebtoken`, `bcryptjs`, `multer`, `cors`, `dotenv`
- **Database:** MongoDB

---

## Project Structure

```text
scms/
├── backend/
│   ├── controllers/       # Route handlers for auth, users, courses, classrooms, timetable, attendance, etc.
│   ├── middleware/        # auth.js (JWT + role guard), upload.js (Multer 10MB), errorHandler.js
│   ├── models/            # Mongoose schemas (User, Course, Classroom, Timetable, Attendance, Material, etc.)
│   ├── routes/            # Express API route definitions
│   ├── uploads/           # Uploaded study materials & assignment submissions
│   ├── .env.example       # Environment variable template
│   ├── index.js           # Express app & MongoDB entry point
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── api/           # Axios instance with auth interceptor
│   │   ├── components/    # Navbar, Sidebar, PrivateRoute, RoleRoute, Modal, Alert, FileUpload, LoadingSpinner
│   │   ├── context/       # AuthContext, ThemeContext (dark/light mode)
│   │   ├── pages/         # Role-based pages under auth/, admin/, teacher/, student/
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── index.html
│   ├── vite.config.js     # Proxies /api to http://localhost:5000
│   └── package.json
├── mock_data/
│   ├── users.csv          # Sample admin, teacher (approved & pending), and student accounts
│   ├── classrooms.csv     # Sample classrooms
│   └── scms_test_cases.csv# QA test cases following standard test template
└── .gitignore
```

---

## Getting Started

### Prerequisites
- **Node.js** (LTS recommended)
- **MongoDB** (local instance or MongoDB Atlas connection string)

### 1. Backend Setup
```bash
cd backend
cp .env.example .env
npm install
```

Update `backend/.env` with your values:
```env
MONGODB_URI=your_mongodb_connection_string_here
JWT_SECRET=your_super_secret_jwt_key_change_in_production
PORT=5000
```

Start the backend server:
```bash
npm run dev
```
The API will run at `http://localhost:5000`.

### 2. Frontend Setup
```bash
cd frontend
npm install
npm run dev
```
The React app will run at `http://localhost:5173` and proxy `/api` requests to `http://localhost:5000`.

---

## Mock Data (Optional)
Sample CSV files are available in `mock_data/` for importing into MongoDB Compass:
- `mock_data/users.csv` — includes `admin@scms.edu`, approved/pending teachers, and students (all using password `Password@123`).
- `mock_data/classrooms.csv` — sample rooms (`CS-101`, `CS-102`, `LAB-201`, `AUD-01`).

When importing `users.csv` via MongoDB Compass, set `isApproved` to **Boolean** and `createdAt`/`updatedAt` to **Date**.

---

## API Overview

| Resource | Base Route | Access |
|---|---|---|
| Auth | `/api/auth` | Public (`register`, `login`), Authenticated (`me`) |
| Users | `/api/users` | Admin (list, approve teacher, enroll/unenroll, delete) |
| Courses | `/api/courses` | Admin (CRUD), Authenticated (view role-filtered) |
| Classrooms | `/api/classrooms` | Admin (CRUD), Authenticated (view) |
| Timetable | `/api/timetable` | Admin (CRUD with clash detection), Authenticated (view) |
| Attendance | `/api/attendance` | Teacher (mark/update/course report), Student (own report + `<75%` alert) |
| Materials | `/api/materials` | Teacher (upload/delete), Authenticated (view/download) |
| Announcements | `/api/announcements` | Admin & Teacher (create/delete), Authenticated (view) |
| Assignments | `/api/assignments` | Teacher (create/grade), Student (submit), Authenticated (download) |
| Results | `/api/results` | Teacher (create/update/publish), Student (view published) |
| Bookings | `/api/bookings` | Teacher & Admin (book/manage extra classroom slots) |
