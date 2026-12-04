const express = require('express');
const router = express.Router();
const { pool } = require('../db');
const {
    getClientQuestions,
    sanitizeQuestionsForClient,
    evaluateAssessment,
    evaluateAssessmentFromQuestions,
    QUESTION_BANKS
} = require('../questions');
const { generateQuestionsWithGemini } = require('../services/geminiQuestions');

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

        // 1. Fetch fresh user information from database (including selected_profile_id & status)
        let student = null;
        try {
            const [users] = await pool.query(
                'SELECT id, full_name, email, college_name, course, study_year, selected_profile_id, assessment_status, current_stream, created_at FROM users WHERE id = ?',
                [userId]
            );
            if (users.length > 0) student = users[0];
        } catch (fetchErr) {
            const [users] = await pool.query(
                'SELECT id, full_name, email, college_name, course, study_year, selected_profile_id, created_at FROM users WHERE id = ?',
                [userId]
            );
            if (users.length > 0) student = users[0];
        }

        if (!student) {
            return res.status(404).json({ success: false, message: 'Student record not found.' });
        }

        // 2. Fetch available job profiles (only those with an active question bank)
        let profiles = [];
        try {
            const [profileRows] = await pool.query(
                'SELECT id, slug, title, category, description, icon, skills, question_count FROM job_profiles ORDER BY id ASC'
            );
            profiles = profileRows.filter(p => Boolean(QUESTION_BANKS[p.slug]));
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

        // Compute completed streams taken by the student
        const streamMap = {};
        for (const a of assessments) {
            const pName = a.profile_name || 'Technical Profile';
            if (!streamMap[pName]) {
                streamMap[pName] = {
                    profile_name: pName,
                    profile_id: a.profile_id,
                    attempts: 0,
                    bestScore: 0,
                    latestScore: parseFloat(a.score_percentage),
                    lastTaken: a.completed_at
                };
            }
            streamMap[pName].attempts += 1;
            const scoreVal = parseFloat(a.score_percentage);
            if (scoreVal > streamMap[pName].bestScore) {
                streamMap[pName].bestScore = scoreVal;
            }
        }
        const completedStreams = Object.values(streamMap).map(s => {
            let statusLabel = 'Developing';
            if (s.bestScore >= 80) statusLabel = 'Industry Ready';
            else if (s.bestScore >= 65) statusLabel = 'Proficient';
            else if (s.bestScore >= 50) statusLabel = 'Foundational';
            else statusLabel = 'Needs Practice';
            return {
                ...s,
                statusLabel
            };
        });

        // Computed status if not already stored
        let computedStatus = student.assessment_status || 'Not Assessed';
        if ((!student.assessment_status || student.assessment_status === 'Not Assessed') && latestAssessment) {
            const scoreVal = parseFloat(latestAssessment.score_percentage);
            let tier = 'Developing';
            if (scoreVal >= 80) tier = 'Industry Ready (Distinction)';
            else if (scoreVal >= 65) tier = 'Proficient Candidate';
            else if (scoreVal >= 50) tier = 'Foundational Stage';
            else tier = 'Needs Practice';
            computedStatus = `${tier} (${scoreVal}%)`;
        }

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
                assessment_status: computedStatus,
                current_stream: student.current_stream || (latestAssessment ? latestAssessment.profile_name : (selectedProfile ? selectedProfile.title : null)),
                created_at: student.created_at
            },
            selectedProfile,
            profiles,
            assessments,
            completedStreams,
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
// PUT /api/dashboard/profile - Update student profile details
// -------------------------------------------------------------
router.put('/profile', async (req, res) => {
    try {
        const userId = req.session.user.id;
        const { fullName, collegeName, course, studyYear, profileSlug } = req.body;

        if (!fullName || !collegeName || !course || !studyYear) {
            return res.status(400).json({
                success: false,
                message: 'Full name, college, course, and year of study are required.'
            });
        }

        let selectedProfileId = req.session.user.selected_profile_id || null;
        let currentStream = null;

        if (profileSlug) {
            const [profiles] = await pool.query(
                'SELECT id, title FROM job_profiles WHERE slug = ? LIMIT 1',
                [profileSlug]
            );
            if (profiles.length > 0) {
                selectedProfileId = profiles[0].id;
                currentStream = profiles[0].title;
            }
        }

        try {
            await pool.query(
                `UPDATE users
                 SET full_name = ?, college_name = ?, course = ?, study_year = ?,
                     selected_profile_id = COALESCE(?, selected_profile_id),
                     current_stream = COALESCE(?, current_stream)
                 WHERE id = ?`,
                [fullName.trim(), collegeName.trim(), course.trim(), studyYear.trim(), selectedProfileId, currentStream, userId]
            );
        } catch (colErr) {
            await pool.query(
                `UPDATE users
                 SET full_name = ?, college_name = ?, course = ?, study_year = ?,
                     selected_profile_id = COALESCE(?, selected_profile_id)
                 WHERE id = ?`,
                [fullName.trim(), collegeName.trim(), course.trim(), studyYear.trim(), selectedProfileId, userId]
            );
        }

        req.session.user.full_name = fullName.trim();
        req.session.user.college_name = collegeName.trim();
        req.session.user.course = course.trim();
        req.session.user.study_year = studyYear.trim();
        if (selectedProfileId) req.session.user.selected_profile_id = selectedProfileId;

        return res.json({
            success: true,
            message: 'Profile details updated successfully.',
            student: {
                full_name: fullName.trim(),
                college_name: collegeName.trim(),
                course: course.trim(),
                study_year: studyYear.trim(),
                selected_profile_id: selectedProfileId,
                current_stream: currentStream
            }
        });
    } catch (err) {
        console.error('Update profile error:', err);
        return res.status(500).json({
            success: false,
            message: 'Failed to update profile details.'
        });
    }
});

// -------------------------------------------------------------
// GET /api/dashboard/profiles - Available job profiles
// -------------------------------------------------------------
router.get('/profiles', async (req, res) => {
    try {
        const [profileRows] = await pool.query(
            'SELECT id, slug, title, category, description, icon, skills, question_count FROM job_profiles ORDER BY id ASC'
        );
        const profiles = profileRows.filter(p => Boolean(QUESTION_BANKS[p.slug]));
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
// GET /api/dashboard/assessment-questions
// Retrieve 10 curated questions for the specified profile (safe for client test taking)
// -------------------------------------------------------------
router.get('/assessment-questions', async (req, res) => {
    try {
        const { profile, difficulty } = req.query;
        if (!profile) {
            return res.status(400).json({ success: false, message: 'Profile parameter is required.' });
        }

        // Try real-time Gemini generation first
        const aiBank = await generateQuestionsWithGemini(profile, difficulty || 'Intermediate');
        if (aiBank) {
            req.session.activeAssessment = {
                profileSlug: profile,
                title: aiBank.title,
                questions: aiBank.questions,
                difficulty: aiBank.difficulty,
                source: 'gemini'
            };

            const clientData = sanitizeQuestionsForClient(
                profile,
                aiBank.title,
                aiBank.timeLimitMinutes,
                aiBank.questions
            );

            return res.json({
                success: true,
                source: 'gemini',
                difficulty: aiBank.difficulty,
                data: clientData
            });
        }

        // Automatic fallback to curated local question bank
        if (req.session) {
            delete req.session.activeAssessment;
        }
        const clientBank = getClientQuestions(profile);
        if (!clientBank) {
            return res.status(404).json({ success: false, message: `Question bank not found for "${profile}".` });
        }

        return res.json({
            success: true,
            source: 'curated',
            difficulty: 'Standard',
            data: clientBank
        });
    } catch (err) {
        console.error('Error fetching assessment questions:', err);
        return res.status(500).json({ success: false, message: 'Failed to retrieve assessment questions.' });
    }
});

// -------------------------------------------------------------
// POST /api/dashboard/submit-assessment
// Submit user answers for assessment, evaluate topic percentages,
// update student profile and readiness status, and store results in MySQL.
// -------------------------------------------------------------
router.post('/submit-assessment', async (req, res) => {
    try {
        const userId = req.session.user.id;
        const { profileSlug, answers } = req.body;

        if (!profileSlug) {
            return res.status(400).json({ success: false, message: 'Profile slug is required.' });
        }

        // 1. Verify profile existence in MySQL
        let [profiles] = await pool.query('SELECT * FROM job_profiles WHERE slug = ? LIMIT 1', [profileSlug]);
        if (profiles.length === 0) {
            // Fallback lookup or create placeholder
            [profiles] = await pool.query('SELECT * FROM job_profiles LIMIT 1');
        }
        const profile = profiles[0] || {
            id: 1,
            slug: profileSlug,
            title: profileSlug.replace('-', ' ').toUpperCase()
        };

        // 2. Evaluate answers against active session questions (if AI-generated) or curated bank
        const active = req.session && req.session.activeAssessment;
        let evaluation;
        if (active && active.profileSlug === profileSlug && Array.isArray(active.questions)) {
            evaluation = evaluateAssessmentFromQuestions(profileSlug, active.title, active.questions, answers || {});
            delete req.session.activeAssessment;
        } else {
            evaluation = evaluateAssessment(profileSlug, answers || {});
        }

        // 3. Persist assessment record in assessments table
        const [insertResult] = await pool.query(
            `INSERT INTO assessments (user_id, profile_id, profile_name, score_percentage, total_questions, correct_answers)
             VALUES (?, ?, ?, ?, ?, ?)`,
            [userId, profile.id, evaluation.profileTitle || profile.title, evaluation.scorePercentage, evaluation.totalQuestions, evaluation.correctAnswers]
        );
        const assessmentId = insertResult ? insertResult.insertId : Date.now();

        // 4. Persist topic breakdown in assessment_skills table
        for (const topicItem of evaluation.topicBreakdown) {
            await pool.query(
                `INSERT INTO assessment_skills (assessment_id, user_id, topic_name, score_percentage, status)
                 VALUES (?, ?, ?, ?, ?)`,
                [assessmentId, userId, topicItem.topic, topicItem.scorePercentage, topicItem.status]
            );
        }

        // 5. Persist recommendations
        for (const rec of evaluation.recommendations) {
            await pool.query(
                `INSERT INTO recommendations (user_id, assessment_id, topic_name, recommended_action)
                 VALUES (?, ?, ?, ?)`,
                [userId, assessmentId, rec.topic, rec.action]
            );
        }

        // 6. Update student profile status & active stream in users table
        const statusString = `${evaluation.readinessStatus} (${evaluation.scorePercentage}%)`;
        try {
            await pool.query(
                'UPDATE users SET selected_profile_id = ?, current_stream = ?, assessment_status = ? WHERE id = ?',
                [profile.id, evaluation.profileTitle || profile.title, statusString, userId]
            );
        } catch (updateErr) {
            try {
                await pool.query(
                    'UPDATE users SET selected_profile_id = ? WHERE id = ?',
                    [profile.id, userId]
                );
            } catch (ignore) { }
        }

        // 7. Synchronize active session
        req.session.user.selected_profile_id = profile.id;
        req.session.user.current_stream = evaluation.profileTitle || profile.title;
        req.session.user.assessment_status = statusString;

        return res.json({
            success: true,
            message: `Assessment evaluated successfully for ${evaluation.profileTitle}!`,
            assessmentId,
            profile: {
                id: profile.id,
                slug: profileSlug,
                title: evaluation.profileTitle
            },
            result: evaluation
        });

    } catch (err) {
        console.error('Submit assessment error:', err);
        return res.status(500).json({ success: false, message: 'Failed to process assessment: ' + err.message });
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

        // Create assessment record (10 questions)
        const total = 10;
        const correct = Math.floor(Math.random() * 4) + 7; // 7 to 10 correct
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
                { topic: 'Java Core & OOP', score: 90, status: 'Strong' },
                { topic: 'Collections Framework', score: 80, status: 'Strong' },
                { topic: 'Exception Handling', score: 75, status: 'Strong' },
                { topic: 'Multithreading & Concurrency', score: 60, status: 'Moderate' },
                { topic: 'Algorithms & Data Structures', score: 50, status: 'Needs Improvement' }
            ];
            sampleRecs = [
                { topic: 'Algorithms & Data Structures', action: 'Practice two-pointer techniques, fast-slow pointers, binary search variations, and heap-based priority queues.' },
                { topic: 'Multithreading & Concurrency', action: 'Study Java Memory Model (JMM), thread lifecycle, volatile memory visibility barriers, and ExecutorService thread pooling.' }
            ];
        } else if (profile.slug === 'python-developer') {
            sampleSkills = [
                { topic: 'Python Fundamentals & Data Types', score: 90, status: 'Strong' },
                { topic: 'OOP & Magic Methods', score: 80, status: 'Strong' },
                { topic: 'Iterators, Generators & Decorators', score: 70, status: 'Moderate' },
                { topic: 'Exception Handling & File I/O', score: 60, status: 'Moderate' },
                { topic: 'Data Structures & Algorithms', score: 50, status: 'Needs Improvement' }
            ];
            sampleRecs = [
                { topic: 'Data Structures & Algorithms', action: 'Analyze time and space complexities using Timsort principles and build custom linked lists and hash tables.' },
                { topic: 'Exception Handling & File I/O', action: 'Practice custom exception hierarchies and context managers using with and the __enter__/__exit__ protocol.' }
            ];
        } else if (profile.slug === 'react-developer') {
            sampleSkills = [
                { topic: 'JSX & Component Architecture', score: 90, status: 'Strong' },
                { topic: 'React Hooks', score: 85, status: 'Strong' },
                { topic: 'State Management & Context API', score: 70, status: 'Moderate' },
                { topic: 'Component Lifecycle & Performance', score: 60, status: 'Moderate' },
                { topic: 'Routing & Asynchronous Data Fetching', score: 45, status: 'Needs Improvement' }
            ];
            sampleRecs = [
                { topic: 'Routing & Asynchronous Data Fetching', action: 'Integrate AbortController with fetch requests to prevent race conditions and implement Suspense boundaries for loading states.' },
                { topic: 'Component Lifecycle & Performance', action: 'Utilize React.memo, useCallback, and useMemo selectively to eliminate redundant rendering cycles in heavy component trees.' }
            ];
        } else {
            // Full Stack Developer
            sampleSkills = [
                { topic: 'Frontend Architecture & State', score: 85, status: 'Strong' },
                { topic: 'REST API & Express Middleware', score: 80, status: 'Strong' },
                { topic: 'SQL & Relational Database Design', score: 70, status: 'Moderate' },
                { topic: 'Authentication & Web Security', score: 60, status: 'Moderate' },
                { topic: 'System Design & Scalability', score: 50, status: 'Needs Improvement' }
            ];
            sampleRecs = [
                { topic: 'System Design & Scalability', action: 'Learn caching architectures using Redis, idempotent REST API design, horizontal scaling, and asynchronous background worker queues.' },
                { topic: 'Authentication & Web Security', action: 'Implement secure session management, salted bcrypt hashing, strict CORS policies, and protection against XSS and CSRF attacks.' }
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

        // Update student status
        const statusLabel = percentage >= 75 ? `Industry Ready (${percentage}%)` : `Developing (${percentage}%)`;
        try {
            await pool.query(
                'UPDATE users SET selected_profile_id = ?, current_stream = ?, assessment_status = ? WHERE id = ?',
                [profile.id, profile.title, statusLabel, userId]
            );
        } catch (e) {
            try {
                await pool.query('UPDATE users SET selected_profile_id = ? WHERE id = ?', [profile.id, userId]);
            } catch (ign) { }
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
