const express = require('express');
const router = express.Router();
const { pool } = require('../db');

// Authentication middleware to protect dashboard API endpoints
function requireAuth(req, res, next) {
    if (!req.session || !req.session.user) {
        return res.status(401).json({
            success: false,
            message: 'Access denied. Please log in to view dashboard data.'
        });
    }
    next();
}

// Apply authentication middleware to all dashboard routes
router.use(requireAuth);

// -------------------------------------------------------------
// GET /api/dashboard/summary
// Comprehensive dashboard payload for the logged-in student
// -------------------------------------------------------------
router.get('/summary', async (req, res) => {
    try {
        const userId = req.session.user.id;

        // 1. Fetch fresh user information from database (including selected_profile_id)
        const [users] = await pool.query(
            'SELECT id, full_name, email, college_name, course, study_year, selected_profile_id, created_at FROM users WHERE id = ?',
            [userId]
        );

        if (users.length === 0) {
            return res.status(404).json({ success: false, message: 'Student record not found.' });
        }
        const student = users[0];

        // 2. Fetch available job profiles
        let profiles = [];
        try {
            const [profileRows] = await pool.query(
                'SELECT id, slug, title, category, description, icon, skills, question_count FROM job_profiles ORDER BY id ASC'
            );
            profiles = profileRows;
        } catch (err) {
            console.warn('Profiles fetch warning:', err.message);
        }

        // 3. Fetch selected profile details if student has one selected
        let selectedProfile = null;
        if (student.selected_profile_id) {
            const matched = profiles.find(p => p.id === student.selected_profile_id);
            if (matched) {
                selectedProfile = matched;
            } else {
                try {
                    const [selRows] = await pool.query(
                        'SELECT id, slug, title, category, description, icon, skills, question_count FROM job_profiles WHERE id = ?',
                        [student.selected_profile_id]
                    );
                    if (selRows.length > 0) selectedProfile = selRows[0];
                } catch (selErr) {
                    console.warn('Selected profile fetch warning:', selErr.message);
                }
            }
        }

        // 4. Fetch assessment history for this student
        let assessments = [];
        try {
            const [assessmentRows] = await pool.query(
                'SELECT id, profile_id, profile_name, score_percentage, total_questions, correct_answers, completed_at FROM assessments WHERE user_id = ? ORDER BY completed_at DESC',
                [userId]
            );
            assessments = assessmentRows;
        } catch (err) {
            console.warn('Assessments fetch warning:', err.message);
        }

        // 5. Latest assessment score
        const latestAssessment = assessments.length > 0 ? assessments[0] : null;

        // 6. Strongest & Weakest skills for this student
        let strongestSkills = [];
        let weakestSkills = [];
        try {
            const [strongRows] = await pool.query(
                `SELECT topic_name, AVG(score_percentage) as average_score, 'Strong' as status
                 FROM assessment_skills
                 WHERE user_id = ? AND (status = 'Strong' OR score_percentage >= 75)
                 GROUP BY topic_name
                 ORDER BY average_score DESC
                 LIMIT 6`,
                [userId]
            );
            strongestSkills = strongRows.map(r => ({
                topic_name: r.topic_name,
                score_percentage: parseFloat(r.average_score).toFixed(1),
                status: 'Strong'
            }));

            const [weakRows] = await pool.query(
                `SELECT topic_name, AVG(score_percentage) as average_score, 'Needs Improvement' as status
                 FROM assessment_skills
                 WHERE user_id = ? AND (status = 'Needs Improvement' OR score_percentage < 60)
                 GROUP BY topic_name
                 ORDER BY average_score ASC
                 LIMIT 6`,
                [userId]
            );
            weakestSkills = weakRows.map(r => ({
                topic_name: r.topic_name,
                score_percentage: parseFloat(r.average_score).toFixed(1),
                status: 'Needs Improvement'
            }));
        } catch (err) {
            console.warn('Skills fetch warning:', err.message);
        }

        // 7. Recommended learning topics for this student
        let recommendations = [];
        try {
            const [recRows] = await pool.query(
                `SELECT id, topic_name, recommended_action, created_at
                 FROM recommendations
                 WHERE user_id = ?
                 ORDER BY created_at DESC
                 LIMIT 8`,
                [userId]
            );
            recommendations = recRows;
        } catch (err) {
            console.warn('Recommendations fetch warning:', err.message);
        }

        return res.json({
            success: true,
            student: {
                id: student.id,
                full_name: student.full_name,
                email: student.email,
                college_name: student.college_name,
                course: student.course,
                study_year: student.study_year,
                selected_profile_id: student.selected_profile_id,
                created_at: student.created_at
            },
            selectedProfile,
            profiles,
            assessments,
            latestAssessment,
            skills: {
                strongest: strongestSkills,
                weakest: weakestSkills
            },
            recommendations
        });

    } catch (err) {
        console.error('Dashboard summary error:', err);
        return res.status(500).json({
            success: false,
            message: 'Failed to retrieve dashboard data.'
        });
    }
});

// -------------------------------------------------------------
// GET /api/dashboard/profiles - Available job profiles
// -------------------------------------------------------------
router.get('/profiles', async (req, res) => {
    try {
        const [profiles] = await pool.query(
            'SELECT id, slug, title, category, description, icon, skills, question_count FROM job_profiles ORDER BY id ASC'
        );
        return res.json({ success: true, profiles });
    } catch (err) {
        console.error('Job profiles error:', err);
        return res.status(500).json({ success: false, message: 'Could not fetch job profiles.' });
    }
});

// -------------------------------------------------------------
// POST /api/dashboard/select-profile
// Save student's selected job profile and return assessment redirect URL
// -------------------------------------------------------------
router.post('/select-profile', async (req, res) => {
    try {
        const userId = req.session.user.id;
        const { profileId, profileSlug } = req.body;

        if (!profileId && !profileSlug) {
            return res.status(400).json({
                success: false,
                message: 'Profile ID or Profile Slug is required.'
            });
        }

        // 1. Verify profile exists in database
        let sql = 'SELECT id, slug, title, category, description, icon, skills, question_count FROM job_profiles WHERE ';
        let val;
        if (profileId) {
            sql += 'id = ? LIMIT 1';
            val = profileId;
        } else {
            sql += 'slug = ? LIMIT 1';
            val = profileSlug;
        }

        const [profiles] = await pool.query(sql, [val]);
        if (profiles.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Selected job profile does not exist.'
            });
        }

        const selectedProfile = profiles[0];

        // 2. Persist selection to users table in MySQL
        await pool.query(
            'UPDATE users SET selected_profile_id = ? WHERE id = ?',
            [selectedProfile.id, userId]
        );

        // 3. Update active session
        req.session.user.selected_profile_id = selectedProfile.id;
        req.session.user.selected_profile = selectedProfile;

        return res.json({
            success: true,
            message: `Selected profile "${selectedProfile.title}" saved successfully.`,
            profile: selectedProfile,
            redirectUrl: `/assessment.html?profile=${selectedProfile.slug}`
        });

    } catch (err) {
        console.error('Profile selection error:', err);
        return res.status(500).json({
            success: false,
            message: 'Failed to save selected profile.'
        });
    }
});

// -------------------------------------------------------------
// GET /api/dashboard/selected-profile
// Retrieve current student's selected profile
// -------------------------------------------------------------
router.get('/selected-profile', async (req, res) => {
    try {
        const userId = req.session.user.id;
        const [users] = await pool.query(
            'SELECT selected_profile_id FROM users WHERE id = ?',
            [userId]
        );

        if (users.length === 0 || !users[0].selected_profile_id) {
            return res.json({ success: true, selectedProfile: null });
        }

        const [profiles] = await pool.query(
            'SELECT id, slug, title, category, description, icon, skills, question_count FROM job_profiles WHERE id = ?',
            [users[0].selected_profile_id]
        );

        return res.json({
            success: true,
            selectedProfile: profiles.length > 0 ? profiles[0] : null
        });

    } catch (err) {
        console.error('Fetch selected profile error:', err);
        return res.status(500).json({ success: false, message: 'Could not fetch selected profile.' });
    }
});

// -------------------------------------------------------------
// POST /api/dashboard/demo-assessment
// Helper to record an assessment attempt for the student's selected profile
// -------------------------------------------------------------
router.post('/demo-assessment', async (req, res) => {
    try {
        const userId = req.session.user.id;
        const { profileSlug } = req.body;

        // Find selected profile
        let [profiles] = await pool.query('SELECT * FROM job_profiles WHERE slug = ? LIMIT 1', [profileSlug || 'java-developer']);
        if (profiles.length === 0) {
            [profiles] = await pool.query('SELECT * FROM job_profiles LIMIT 1');
        }
        const profile = profiles[0] || {
            id: 1,
            title: 'Java Developer',
            skills: 'Java Fundamentals, OOP, Collections, DSA'
        };

        // Create assessment record
        const total = 15;
        const correct = Math.floor(Math.random() * 5) + 9; // 9 to 13 correct
        const percentage = ((correct / total) * 100).toFixed(1);

        const [insertResult] = await pool.query(
            `INSERT INTO assessments (user_id, profile_id, profile_name, score_percentage, total_questions, correct_answers)
             VALUES (?, ?, ?, ?, ?, ?)`,
            [userId, profile.id, profile.title, percentage, total, correct]
        );
        const assessmentId = insertResult.insertId;

        // Sample topic skills based on role
        let sampleSkills = [];
        let sampleRecs = [];

        if (profile.slug === 'java-developer') {
            sampleSkills = [
                { topic: 'Java Fundamentals', score: 85, status: 'Strong' },
                { topic: 'Exception Handling', score: 80, status: 'Strong' },
                { topic: 'OOP Principles', score: 72, status: 'Moderate' },
                { topic: 'Arrays & Strings', score: 55, status: 'Needs Improvement' },
                { topic: 'Collections Framework', score: 40, status: 'Needs Improvement' }
            ];
            sampleRecs = [
                { topic: 'Java Collections', action: 'Review ArrayList, LinkedList, HashMap, HashSet implementations and iterator traversal.' },
                { topic: 'Arrays & Strings', action: 'Practice two-pointer techniques, sliding window patterns, and string manipulation exercises.' }
            ];
        } else if (profile.slug === 'python-developer') {
            sampleSkills = [
                { topic: 'Python Fundamentals', score: 90, status: 'Strong' },
                { topic: 'Lists, Tuples & Dicts', score: 82, status: 'Strong' },
                { topic: 'OOP & Classes', score: 68, status: 'Moderate' },
                { topic: 'File I/O & Exception Handling', score: 58, status: 'Needs Improvement' },
                { topic: 'Decorators & Generators', score: 45, status: 'Needs Improvement' }
            ];
            sampleRecs = [
                { topic: 'Decorators & Generators', action: 'Study closure functions, wrapper syntax with @functools.wraps, and memory-efficient generator yields.' },
                { topic: 'Exception Handling', action: 'Practice custom Exception classes, try-except-else-finally blocks, and context managers.' }
            ];
        } else if (profile.slug === 'react-developer') {
            sampleSkills = [
                { topic: 'JSX & Component Rendering', score: 88, status: 'Strong' },
                { topic: 'Props & Event Handling', score: 84, status: 'Strong' },
                { topic: 'useState & useEffect Hooks', score: 70, status: 'Moderate' },
                { topic: 'Component Lifecycle & Cleanup', score: 56, status: 'Needs Improvement' },
                { topic: 'Context API & Global State', score: 42, status: 'Needs Improvement' }
            ];
            sampleRecs = [
                { topic: 'Context API & State Management', action: 'Master createContext, Provider patterns, useContext hook, and avoid redundant component re-renders.' },
                { topic: 'useEffect Lifecycle', action: 'Review dependency array management, cleanup return functions, and stale closure prevention.' }
            ];
        } else {
            // Full Stack Developer
            sampleSkills = [
                { topic: 'Frontend UI & React Basics', score: 85, status: 'Strong' },
                { topic: 'Express REST Endpoints', score: 78, status: 'Strong' },
                { topic: 'Session & Auth Middleware', score: 65, status: 'Moderate' },
                { topic: 'Database Schema & Joins', score: 54, status: 'Needs Improvement' },
                { topic: 'API Performance & Indexing', score: 40, status: 'Needs Improvement' }
            ];
            sampleRecs = [
                { topic: 'Database Optimization', action: 'Learn B-Tree indexing, foreign key constraints, connection pooling, and SQL query execution plans.' },
                { topic: 'API Architecture', action: 'Practice RESTful error handlers, rate limiting, CORS configuration, and token validation.' }
            ];
        }

        for (const s of sampleSkills) {
            await pool.query(
                `INSERT INTO assessment_skills (assessment_id, user_id, topic_name, score_percentage, status)
                 VALUES (?, ?, ?, ?, ?)`,
                [assessmentId, userId, s.topic, s.score, s.status]
            );
        }

        for (const r of sampleRecs) {
            await pool.query(
                `INSERT INTO recommendations (user_id, assessment_id, topic_name, recommended_action)
                 VALUES (?, ?, ?, ?)`,
                [userId, assessmentId, r.topic, r.action]
            );
        }

        return res.json({
            success: true,
            message: `Assessment completed for ${profile.title}!`,
            assessmentId,
            profileName: profile.title
        });

    } catch (err) {
        console.error('Demo assessment error:', err);
        return res.status(500).json({ success: false, message: 'Failed to create assessment sample.' });
    }
});

module.exports = router;
