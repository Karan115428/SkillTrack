# SkillTrack – Technical Skill Assessment and Recommendation System
## Phase 1: Student Registration and Login Authentication

**Institution:** Dev Bhoomi Uttarakhand University (DBUU)  
**Department:** Computer Science & Engineering (School of Engineering & Computing)  
**Authors:** Karan Dimri (23BTCSE0370), Nirmal Mamgai (23BTCSE0015), Pranjali Priya (23BTCSE0126)  
**Supervisor:** Mr. Mukesh Rajput, Professor, CSE Department  

---

## 📌 Overview

**SkillTrack** is a centralized web-based platform that evaluates students' technical skills across selected roles (e.g., Java Developer, Web Developer, Frontend/Backend Developer) and translates assessment results into concrete, topic-level learning recommendations.

**Phase 1** establishes the foundation of the platform:
1. **Secure Student Registration** with client and server-side validation.
2. **Student Login** with secure password verification and optional "Remember Me" session persistence.
3. **Session Management** using `express-session` and HttpOnly cookies.
4. **Relational Storage in MySQL** with parameterized queries and `bcrypt` password hashing.
5. **Authenticated Student Dashboard** (`dashboard.html`) and logout functionality.

---

## 🛠️ Technology Stack

- **Frontend:** HTML5, CSS3 (Modern Flex/Grid responsive UI), Vanilla JavaScript (ES6+ Fetch API)
- **Backend:** Node.js, Express.js
- **Database:** MySQL (via `mysql2/promise` with connection pooling)
- **Authentication:** `express-session`, `bcryptjs`
- **Configuration:** `dotenv`

---

## 📁 Project Structure

```
skilltrack/
├── .env                  # Environment variables (DB credentials, session secret)
├── .env.example          # Template for environment configuration
├── .gitignore            # Git exclusion for node_modules and .env
├── package.json          # Node dependencies & npm scripts
├── db.js                 # MySQL connection pool & auto-table initialization
├── schema.sql            # MySQL schema for database and users table
├── server.js             # Express application entry point & session guard
├── routes/
│   ├── auth.js           # API endpoints (/register, /login, /logout, /me)
│   └── dashboard.js      # Dashboard & Profile endpoints (/summary, /profiles, /select-profile, /demo-assessment)
├── public/
│   ├── index.html        # Entry landing redirect
│   ├── register.html     # Student Registration Page
│   ├── login.html        # Student Login Page
│   ├── dashboard.html    # Student Dashboard (Profile, Assessments, Skills, Recommendations)
│   ├── profiles.html     # Dedicated Job Profile Selection Page
│   ├── assessment.html   # Role Assessment Workspace & Guidelines
│   ├── css/
│   │   └── style.css     # Unified modern responsive styling
│   └── js/
│       ├── register.js   # Client registration logic & validation
│       ├── login.js      # Client login logic & session redirect
│       ├── dashboard.js  # Dynamic dashboard rendering & assessment simulation
│       ├── profiles.js   # Job profile selection & database synchronization
│       └── assessment.js # Assessment workspace & dynamic topic scoring
└── tests/
    ├── auth_inprocess.test.js # Authentication test suite (11/11 passing)
    ├── dashboard.test.js      # Dashboard & Job Profile Selection suite (9/9 passing)
    └── auth.test.js           # Network-based end-to-end test suite
```

---

## 🗄️ Database Schema (`users` Table)

```sql
CREATE DATABASE IF NOT EXISTS skilltrack_db;
USE skilltrack_db;

CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    full_name VARCHAR(100) NOT NULL,
    email VARCHAR(150) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    college_name VARCHAR(150) NOT NULL,
    course VARCHAR(100) NOT NULL,
    study_year VARCHAR(20) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
```

---

## 🚀 How to Run the Application

### Step 1: Start MySQL Server (e.g., via XAMPP)
1. Open the **XAMPP Control Panel**.
2. Click **Start** next to **MySQL** (Default port: `3306`).
3. *(Optional)* If you want to create the database manually, you can open phpMyAdmin (`http://localhost/phpmyadmin`) or MySQL console and run the commands in `schema.sql`.  
   *(Note: The application also automatically creates the database and `users` table on startup if they don't already exist!)*

### Step 2: Configure Environment Variables
Verify your MySQL credentials inside `.env`:
```env
PORT=3000
SESSION_SECRET=skilltrack_super_secure_session_key_2026
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=
DB_NAME=skilltrack_db
DB_PORT=3306
```

### Step 3: Install Dependencies
Open your terminal in the `skilltrack` project directory and run:
```bash
npm install
```

### Step 4: Run the Server
```bash
npm start
```
The server will start at:
- **Application URL:** `http://localhost:3000`
- **Registration Page:** `http://localhost:3000/register.html`
- **Login Page:** `http://localhost:3000/login.html`
- **Dashboard:** `http://localhost:3000/dashboard.html`

---

## 🧪 Running the Automated Tests

To run the automated authentication test suite verifying all 11 test cases:
```bash
npm test
```

### Tested Scenarios:
1. Missing required field validation (400 Bad Request)
2. Password mismatch validation (400 Bad Request)
3. Password minimum length check (400 Bad Request)
4. Successful student registration & bcrypt hashing (201 Created)
5. Duplicate email rejection (409 Conflict)
6. Login attempt with incorrect password (401 Unauthorized)
7. Login attempt with non-existent email (401 Unauthorized)
8. Successful login & session generation (200 OK)
9. Session verification & profile retrieval `/api/me` (200 OK)
10. Unauthenticated access prevention to protected routes (401 Unauthorized)
11. Session destruction on logout (200 OK)

---

## 🔒 Security Best Practices Implemented

- **No Plaintext Passwords:** All passwords hashed with `bcryptjs` (salt rounds = 10) before touching the database.
- **SQL Injection Prevention:** 100% of queries use parameterized bindings (`?`).
- **Secret Isolation:** Database credentials and session keys stored strictly in `.env`, excluded from version control via `.gitignore`.
- **Session Protection:** Session cookies configured with `httpOnly: true`, `sameSite: 'lax'`, preventing client-side script tampering.
- **Double-Layer Validation:** Inputs validated on both the client side (instant UI feedback) and server side (resilient against API tampering).
- **Protected Routing:** Direct access to `/dashboard` or `/dashboard.html` without an active session automatically redirects the visitor to `/login.html`.
