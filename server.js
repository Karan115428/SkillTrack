require('dotenv').config();
const express = require('express');
const session = require('express-session');
const path = require('path');
const { initDatabase } = require('./db');
const authRoutes = require('./routes/auth');
const dashboardRoutes = require('./routes/dashboard');

const app = express();
const PORT = process.env.PORT || 3000;

// Body parsing middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Express Session configuration
app.use(session({
    secret: process.env.SESSION_SECRET || 'skilltrack_dev_secret_key_2026',
    resave: false,
    saveUninitialized: false,
    cookie: {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        maxAge: 24 * 60 * 60 * 1000 // default 24 hours
    }
}));

// Route guard for authenticated pages
app.get(['/dashboard', '/dashboard.html', '/profiles', '/profiles.html', '/profile', '/profile.html', '/assessment', '/assessment.html'], (req, res, next) => {
    if (!req.session || !req.session.user) {
        return res.redirect('/login.html');
    }
    next();
});

// If user is already logged in, redirect /login and /register to /dashboard.html
app.get(['/login', '/login.html', '/register', '/register.html'], (req, res, next) => {
    if (req.session && req.session.user) {
        return res.redirect('/dashboard.html');
    }
    next();
});

// Serve static frontend assets
app.use(express.static(path.join(__dirname, 'public')));

// Mount API routes
app.use('/api', authRoutes);
app.use('/api/dashboard', dashboardRoutes);

// Root route redirect
app.get('/', (req, res) => {
    if (req.session && req.session.user) {
        return res.redirect('/dashboard.html');
    }
    res.redirect('/login.html');
});

// 404 handler
app.use((req, res) => {
    res.status(404).send('Page not found');
});

// Start server if executed directly
if (require.main === module) {
    initDatabase().then(() => {
        app.listen(PORT, () => {
            console.log(`====================================================`);
            console.log(`🎓 SkillTrack - Technical Skill Assessment System`);
            console.log(`🚀 Server running at: http://localhost:${PORT}`);
            console.log(`📝 Registration: http://localhost:${PORT}/register.html`);
            console.log(`🔑 Login: http://localhost:${PORT}/login.html`);
            console.log(`====================================================`);
        });
    });
}

module.exports = app;
