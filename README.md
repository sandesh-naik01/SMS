<<<<<<< HEAD
# 🎓 Student Management System (MERN Stack)

A full-stack web application for the Academic Department to manage student records with role-based access for Admin, Teachers, and Students.

---

## 📁 Project Structure

```
student-management-system/
├── server/                  # Express + MongoDB Backend
│   ├── models/
│   │   ├── User.js          # User model (Admin, Teacher, Student accounts)
│   │   └── Student.js       # Student profile model
│   ├── routes/
│   │   ├── auth.js          # Login for all roles
│   │   ├── admin.js         # Admin: manage teachers & students
│   │   ├── teacher.js       # Teacher: manage student records
│   │   └── student.js       # Student: view own profile only
│   ├── middleware/
│   │   └── auth.js          # JWT authentication & role authorization
│   ├── utils/
│   │   └── seedAdmin.js     # Auto-creates default admin on first run
│   ├── index.js             # Express server entry point
│   ├── .env.example         # Environment variable template
│   └── package.json
│
├── client/                  # React Frontend
│   ├── src/
│   │   ├── context/
│   │   │   └── AuthContext.js     # Global auth state
│   │   ├── utils/
│   │   │   └── api.js             # Axios API calls
│   │   ├── components/
│   │   │   ├── Sidebar.js         # Navigation sidebar
│   │   │   ├── StudentModal.js    # Add/Edit student form
│   │   │   ├── TeacherModal.js    # Add/Edit teacher form
│   │   │   └── ConfirmDialog.js   # Delete confirmation
│   │   ├── pages/
│   │   │   ├── Login.js           # Login page (all roles)
│   │   │   ├── AdminDashboard.js  # Admin panel
│   │   │   ├── TeacherDashboard.js# Teacher panel
│   │   │   └── StudentDashboard.js# Student view
│   │   ├── App.js                 # Router & protected routes
│   │   ├── App.css                # Global styles (dark theme)
│   │   └── index.js
│   └── package.json
│
├── package.json             # Root scripts (concurrently)
└── README.md
```

---

## 🚀 Setup & Installation

### Prerequisites
- Node.js v16+
- MongoDB (local or MongoDB Atlas)
- npm or yarn

### Step 1: Clone / Download the project
```bash
cd student-management-system
```

### Step 2: Install all dependencies
```bash
npm run install-all
```

### Step 3: Configure environment variables
```bash
cd server
cp .env.example .env
```
Edit `server/.env`:
```env
PORT=5000
MONGO_URI=mongodb://localhost:27017/student_management_system
JWT_SECRET=your_super_secret_key_change_this
JWT_EXPIRE=7d
```

### Step 4: Start the application
```bash
# From root directory — runs both server and client
npm run dev
```

- **Backend** runs on: `http://localhost:5000`
- **Frontend** runs on: `http://localhost:3000`

---

## 🔐 Default Login Credentials

On first startup, a default Admin account is automatically created:

| Role  | Email           | Password  |
|-------|-----------------|-----------|
| Admin | admin@sms.edu   | admin123  |

> ⚠️ Change the admin password after first login in production.

---

## 👥 Roles & Permissions

### 🔴 Admin
- Login with admin credentials
- Add / Edit / Delete Teacher accounts (grant login access)
- Add / Edit / Delete Student records
- Optionally create login accounts for students
- View dashboard with charts and statistics

### 🟡 Teacher
- Login with credentials provided by Admin
- Add / Edit / Delete Student records
- Filter students by semester or search
- View department statistics

### 🟢 Student
- Login with credentials created by Admin
- View **only** their own profile (read-only)
- See personal details, attendance, marks, and result
- **Cannot** update or delete any records

---

## 🧩 API Endpoints

### Auth
| Method | Endpoint         | Description       |
|--------|-----------------|-------------------|
| POST   | /api/auth/login | Login (all roles) |
| GET    | /api/auth/me    | Get current user  |

### Admin
| Method | Endpoint                    | Description            |
|--------|-----------------------------|------------------------|
| GET    | /api/admin/dashboard        | Stats & charts data    |
| GET    | /api/admin/teachers         | List all teachers      |
| POST   | /api/admin/teachers         | Add a teacher          |
| PUT    | /api/admin/teachers/:id     | Update a teacher       |
| DELETE | /api/admin/teachers/:id     | Delete a teacher       |
| GET    | /api/admin/students         | List all students      |
| POST   | /api/admin/students         | Add a student          |
| PUT    | /api/admin/students/:id     | Update a student       |
| DELETE | /api/admin/students/:id     | Delete a student       |

### Teacher
| Method | Endpoint                    | Description            |
|--------|-----------------------------|------------------------|
| GET    | /api/teacher/dashboard      | Teacher stats          |
| GET    | /api/teacher/students       | List students (filter) |
| POST   | /api/teacher/students       | Add a student          |
| PUT    | /api/teacher/students/:id   | Update a student       |
| DELETE | /api/teacher/students/:id   | Delete a student       |

### Student
| Method | Endpoint              | Description              |
|--------|-----------------------|--------------------------|
| GET    | /api/student/profile  | Own profile (read-only)  |

---

## 📦 Tech Stack

| Layer     | Technology                    |
|-----------|-------------------------------|
| Frontend  | React 18, React Router v6     |
| Styling   | Custom CSS (dark theme)       |
| Charts    | Recharts                      |
| Alerts    | React Toastify                |
| Backend   | Node.js, Express.js           |
| Database  | MongoDB, Mongoose             |
| Auth      | JWT (JSON Web Tokens)         |
| Security  | bcryptjs (password hashing)   |

---

## 🎨 Features

- ✅ Role-based authentication (Admin / Teacher / Student)
- ✅ JWT token security with bcrypt password hashing
- ✅ Admin dashboard with bar charts & pie charts
- ✅ Add/Edit/Delete students and teachers via modals
- ✅ Student login account creation (optional, by Admin)
- ✅ Attendance progress bars with color coding
- ✅ Semester filtering and search
- ✅ Responsive dark academic theme
- ✅ Toast notifications for all actions
- ✅ Auto-seeded admin account on first run

---

## 🔧 Deployment Tips

For production, set `NODE_ENV=production` and serve the React build via Express:
```js
// In server/index.js add:
const path = require('path');
app.use(express.static(path.join(__dirname, '../client/build')));
app.get('*', (req, res) => res.sendFile(path.join(__dirname, '../client/build/index.html')));
```
Then run `npm run build` in the client folder.
=======
# Sms
student management system
>>>>>>> f1b5531d729fa27a1fc8a2773e7ef7e7a963c587
