const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const { pool } = require('../db');

// Validation helper
function validateRegistrationInput({ fullName, email, password, confirmPassword, collegeName, course, studyYear }) {
    if (!fullName || typeof fullName !== 'string' || fullName.trim().length === 0) {
        return { isValid: false, field: 'fullName', message: 'Full name is required.' };
    }
    if (fullName.trim().length > 100) {
        return { isValid: false, field: 'fullName', message: 'Full name must be under 100 characters.' };
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!email || typeof email !== 'string' || !emailRegex.test(email.trim())) {
        return { isValid: false, field: 'email', message: 'A valid email address is required.' };
    }
    if (email.trim().length > 150) {
        return { isValid: false, field: 'email', message: 'Email address must be under 150 characters.' };
    }

    if (!password || typeof password !== 'string' || password.length < 6) {
        return { isValid: false, field: 'password', message: 'Password must be at least 6 characters long.' };
    }

    if (password !== confirmPassword) {
        return { isValid: false, field: 'confirmPassword', message: 'Passwords do not match.' };
    }

    if (!collegeName || typeof collegeName !== 'string' || collegeName.trim().length === 0) {
        return { isValid: false, field: 'collegeName', message: 'College name is required.' };
    }
    if (collegeName.trim().length > 150) {
        return { isValid: false, field: 'collegeName', message: 'College name must be under 150 characters.' };
    }

    if (!course || typeof course !== 'string' || course.trim().length === 0) {
        return { isValid: false, field: 'course', message: 'Course is required.' };
    }

    if (!studyYear || typeof studyYear !== 'string' || studyYear.trim().length === 0) {
        return { isValid: false, field: 'studyYear', message: 'Year of study is required.' };
    }

    return { isValid: true };
}

// -------------------------------------------------------------
// POST /api/register - Register a new student
// -------------------------------------------------------------
router.post('/register', async (req, res) => {
    try {
        const { fullName, email, password, confirmPassword, collegeName, course, studyYear } = req.body;

        // 1. Backend input validation
        const validation = validateRegistrationInput({
            fullName,
            email,
            password,
            confirmPassword,
            collegeName,
            course,
            studyYear
        });

        if (!validation.isValid) {
            return res.status(400).json({
                success: false,
                field: validation.field,
                message: validation.message
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        // 2. Check if email already exists using parameterized query
        const checkSql = 'SELECT id FROM users WHERE email = ? LIMIT 1';
        const [existingUsers] = await pool.query(checkSql, [normalizedEmail]);

        if (existingUsers.length > 0) {
            return res.status(409).json({
                success: false,
                field: 'email',
                message: 'This email is already registered. Please sign in or use another email.'
            });
        }

        // 3. Hash password using bcrypt (cost factor 10)
        const saltRounds = 10;
        const passwordHash = await bcrypt.hash(password, saltRounds);

        // 4. Insert student into database using parameterized query
        const insertSql = `
            INSERT INTO users (full_name, email, password_hash, college_name, course, study_year)
            VALUES (?, ?, ?, ?, ?, ?)
        `;
        const insertValues = [
            fullName.trim(),
            normalizedEmail,
            passwordHash,
            collegeName.trim(),
            course.trim(),
            studyYear.trim()
        ];

        const [result] = await pool.query(insertSql, insertValues);

        return res.status(201).json({
            success: true,
            message: 'Registration successful! You can now log in.',
            userId: result.insertId
        });

    } catch (err) {
        console.error('Registration server error:', err);
        const message = err.code === 'ECONNREFUSED'
            ? 'Database connection refused. Please start MySQL in XAMPP and try again.'
            : 'An unexpected server error occurred during registration. Please try again.';
        return res.status(500).json({
            success: false,
            message
        });
    }
});

// -------------------------------------------------------------
// POST /api/login - Authenticate student
// -------------------------------------------------------------
router.post('/login', async (req, res) => {
    try {
        const { email, password, rememberMe } = req.body;

        // Validation
        if (!email || !password) {
            return res.status(400).json({
                success: false,
                message: 'Please provide both email and password.'
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        // 1. Fetch user by email using parameterized query
        const selectSql = `
            SELECT id, full_name, email, password_hash, college_name, course, study_year, created_at
            FROM users
            WHERE email = ?
            LIMIT 1
        `;
        const [users] = await pool.query(selectSql, [normalizedEmail]);

        if (users.length === 0) {
            return res.status(401).json({
                success: false,
                message: 'Invalid email or password.'
            });
        }

        const user = users[0];

        // 2. Compare password with bcrypt hash
        const isMatch = await bcrypt.compare(password, user.password_hash);
        if (!isMatch) {
            return res.status(401).json({
                success: false,
                message: 'Invalid email or password.'
            });
        }

        // 3. Set up session
        req.session.user = {
            id: user.id,
            full_name: user.full_name,
            email: user.email,
            college_name: user.college_name,
            course: user.course,
            study_year: user.study_year,
            created_at: user.created_at
        };

        // If remember me is requested, persist cookie for 30 days
        if (rememberMe) {
            req.session.cookie.maxAge = 30 * 24 * 60 * 60 * 1000; // 30 days
        } else {
            req.session.cookie.expires = false; // browser session cookie
        }

        return res.json({
            success: true,
            message: 'Login successful!',
            user: {
                id: user.id,
                full_name: user.full_name,
                email: user.email
            }
        });

    } catch (err) {
        console.error('Login server error:', err);
        const message = err.code === 'ECONNREFUSED'
            ? 'Database connection refused. Please start MySQL in XAMPP and try again.'
            : 'An unexpected server error occurred during login. Please try again.';
        return res.status(500).json({
            success: false,
            message
        });
    }
});

// -------------------------------------------------------------
// GET /api/me - Retrieve current logged-in student info
// -------------------------------------------------------------
router.get('/me', (req, res) => {
    if (req.session && req.session.user) {
        return res.json({
            authenticated: true,
            user: req.session.user
        });
    }
    return res.status(401).json({
        authenticated: false,
        message: 'No active authenticated session.'
    });
});

// -------------------------------------------------------------
// POST /api/logout - End student session
// -------------------------------------------------------------
router.post('/logout', (req, res) => {
    if (!req.session) {
        return res.json({ success: true, message: 'Already logged out.' });
    }

    req.session.destroy(err => {
        if (err) {
            console.error('Logout error:', err);
            return res.status(500).json({ success: false, message: 'Could not log out. Please try again.' });
        }
        res.clearCookie('connect.sid');
        return res.json({ success: true, message: 'Logged out successfully.' });
    });
});

module.exports = router;
