# 🎓 Campus Management System

## 📌 Project Overview
The Campus Management System is a web-based application designed to provide an intuitive and efficient platform for students, faculty, and administrators. It simplifies academic processes such as course browsing, admissions, user authentication, and communication.

*This project is developed as part of the DCA program at Presidency College, Kempapura Hebbal, Bangalore.*

---

## 🚀 Features

### 🖥️ Frontend Modules (Client-Side)

**1. Homepage**
- Clean and responsive landing page
- Quick navigation links: Admissions, Courses, Departments, Contact
- JavaScript-powered: Menu toggles, Smooth scrolling, Responsive layouts

**2. User Authentication UI Module**
- Login & Registration forms (Student/Admin)
- JavaScript validation: Email format check, Password length validation, Empty field detection
- Interactive UI: Animated input fields, Clean form design

**3. Campus Dashboard UI Module**
- Displays: Campus information, User profile details, Available courses

**4. Course Catalog & Department UI Module**
- Displays courses such as: BCA, BBA, MCA, MBA, B.Tech, M.Tech
- UI Components: Tables, Cards, Category filters
- JavaScript features: Search functionality, Dynamic filtering

**5. Admission / Enrollment Form UI**
- Structured admission form: Personal details, Contact information
- Features: Real-time validation, Error indicators, User-friendly layout

---

### ⚙️ Backend Modules (Server-Side)

*Technologies Implemented: Node.js, Express, SQLite*

**1. User Authentication & Session Management**
- Validates user credentials
- Role-based access (Student/Admin)
- Secure login & logout system
- Persistent Session handling (`express-session`)

**2. Course & Department Management**
- Maintains course and enrollment database dynamically
- Real-time data fetching for student dashboards

**3. Notifications & Announcement Module**
- Admin can: Create announcements, Update announcements, Delete announcements
- Students receive real-time updates via dashboard widgets

**4. Feedback & Contact Form Module**
- Stores: User queries, Feedback messages, Admission attempts
- Admin dashboard: Securely view submissions, monitor system data

---

## 🛠️ Technologies Used

**Frontend**
- HTML5
- CSS3
- JavaScript (Vanilla)

**Backend**
- Node.js
- Express.js
- SQLite3 (Relational Database)

---

## 📂 Project Structure
```text
campus-management-system/
│── index.html
│── login.html
│── dashboard.html
│── course.html
│── gallery.html
│── blog.html
│── contact.html
│── admin.html
│── public/
│   ├── css/
│   │   └── style.css
│   ├── images/
│── data/
│   └── database.sqlite
│── server.js
│── package.json
```

---

## 🔐 User Roles

### 👨‍🎓 Student
- Register/Login securely
- View course catalogs
- 1-Click Course Enrollment
- Receive Notifications and Campus Updates

### 🛠️ Admin
- Secure Admin Authentication
- Manage courses & departments
- View Admission Form Responses
- Track User Feedback & Support Queries
- Manage users interactions

---

## 📌 Future Enhancements
- [ ] Real-time notifications integration via WebSockets
- [ ] Payment gateway for admissions execution
- [ ] Progressive Web App (PWA) Mobile version
- [ ] Advanced role-based permissions (Faculty/Teachers)
