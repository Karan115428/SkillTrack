// SkillTrack - Automated Dashboard & Job Profile Selection Test Suite
const assert = require('assert');
const { EventEmitter } = require('events');

// In-memory test store
const usersTable = [
    {
        id: 1,
        full_name: 'Karan Dimri',
        email: 'karan.dimri@dbuu.ac.in',
        password_hash: '$2a$10$abcdefghijklmnopqrstuvwxyz1234567890',
        college_name: 'Dev Bhoomi Uttarakhand University',
        course: 'B.Tech CSE',
        study_year: '4th Year',
        selected_profile_id: null,
        created_at: new Date('2026-11-20T10:00:00Z')
    }
];

// The four required job profiles
const jobProfilesTable = [
    { id: 1, slug: 'java-developer', title: 'Java Developer', category: 'Backend & Enterprise', description: 'Enterprise Java', icon: '☕', skills: 'Java Fundamentals, OOP, Collections, DSA', question_count: 15 },
    { id: 2, slug: 'python-developer', title: 'Python Developer', category: 'Scripting & Backend', description: 'Python dev', icon: '🐍', skills: 'Python, OOP, Data Structures', question_count: 15 },
    { id: 3, slug: 'react-developer', title: 'React Developer', category: 'Frontend Engineering', description: 'React single page apps', icon: '⚛️', skills: 'HTML5, CSS3, JavaScript ES6+, React Hooks', question_count: 15 },
    { id: 4, slug: 'full-stack-developer', title: 'Full Stack Developer', category: 'Full Stack Engineering', description: 'End-to-end full stack web', icon: '🚀', skills: 'Frontend, Backend, Databases, REST APIs', question_count: 15 }
];

let assessmentsTable = [];
let skillsTable = [];
let recommendationsTable = [];
let nextAssessId = 1;

// Override DB pool.query with mock for dashboard & profile tests
const db = require('../db');
db.pool.query = async (sql, values = []) => {
    const cleanSql = sql.replace(/\s+/g, ' ').trim();

    // 1. SELECT * FROM users WHERE id = ?
    if (cleanSql.includes('FROM users WHERE id = ?')) {
        const id = values[0];
        const found = usersTable.filter(u => u.id === id);
        return [found];
    }

    // 2. UPDATE users
    if (cleanSql.includes('UPDATE users SET')) {
        if (cleanSql.includes('selected_profile_id = ?, current_stream = ?, assessment_status = ? WHERE id = ?')) {
            const [profileId, currentStream, status, userId] = values;
            const u = usersTable.find(user => user.id === userId);
            if (u) {
                u.selected_profile_id = profileId;
                u.current_stream = currentStream;
                u.assessment_status = status;
            }
            return [{ affectedRows: 1 }];
        }
        if (cleanSql.includes('selected_profile_id = ? WHERE id = ?')) {
            const [profileId, userId] = values;
            const u = usersTable.find(user => user.id === userId);
            if (u) {
                u.selected_profile_id = profileId;
            }
            return [{ affectedRows: 1 }];
        }
        return [{ affectedRows: 1 }];
    }

    // 3. SELECT * FROM job_profiles
    if (cleanSql.includes('FROM job_profiles')) {
        if (cleanSql.includes('WHERE slug = ?')) {
            const slug = values[0];
            const found = jobProfilesTable.filter(p => p.slug === slug);
            return [found];
        }
        if (cleanSql.includes('WHERE id = ?')) {
            const id = values[0];
            const found = jobProfilesTable.filter(p => p.id === id);
            return [found];
        }
        if (cleanSql.includes('WHERE slug = ? OR id = ?') || cleanSql.includes('WHERE id = ? LIMIT 1')) {
            const val = values[0];
            const found = jobProfilesTable.filter(p => p.slug === val || p.id === val);
            return [found];
        }
        return [jobProfilesTable];
    }

    // 4. SELECT * FROM assessments WHERE user_id = ?
    if (cleanSql.includes('FROM assessments WHERE user_id = ?')) {
        const userId = values[0];
        const found = assessmentsTable.filter(a => a.user_id === userId);
        return [found];
    }

    // 5. Strong skills query
    if (cleanSql.includes('FROM assessment_skills') && cleanSql.includes("status = 'Strong'")) {
        const userId = values[0];
        const found = skillsTable
            .filter(s => s.user_id === userId && (s.status === 'Strong' || s.score_percentage >= 75))
            .map(s => ({ topic_name: s.topic_name, average_score: s.score_percentage, status: 'Strong' }));
        return [found];
    }

    // 6. Weak skills query
    if (cleanSql.includes('FROM assessment_skills') && cleanSql.includes("status = 'Needs Improvement'")) {
        const userId = values[0];
        const found = skillsTable
            .filter(s => s.user_id === userId && (s.status === 'Needs Improvement' || s.score_percentage < 60))
            .map(s => ({ topic_name: s.topic_name, average_score: s.score_percentage, status: 'Needs Improvement' }));
        return [found];
    }

    // 7. Recommendations query
    if (cleanSql.includes('FROM recommendations WHERE user_id = ?')) {
        const userId = values[0];
        const found = recommendationsTable.filter(r => r.user_id === userId);
        return [found];
    }

    // 8. INSERT INTO assessments
    if (cleanSql.includes('INSERT INTO assessments')) {
        const [user_id, profile_id, profile_name, score_percentage, total_questions, correct_answers] = values;
        const newRecord = {
            id: nextAssessId++,
            user_id,
            profile_id,
            profile_name,
            score_percentage,
            total_questions,
            correct_answers,
            completed_at: new Date()
        };
        assessmentsTable.push(newRecord);
        return [{ insertId: newRecord.id }];
    }

    // 9. INSERT INTO assessment_skills
    if (cleanSql.includes('INSERT INTO assessment_skills')) {
        const [assessment_id, user_id, topic_name, score_percentage, status] = values;
        const newSkill = { id: skillsTable.length + 1, assessment_id, user_id, topic_name, score_percentage, status };
        skillsTable.push(newSkill);
        return [{ insertId: newSkill.id }];
    }

    // 10. INSERT INTO recommendations
    if (cleanSql.includes('INSERT INTO recommendations')) {
        const [user_id, assessment_id, topic_name, recommended_action] = values;
        const newRec = { id: recommendationsTable.length + 1, user_id, assessment_id, topic_name, recommended_action, created_at: new Date() };
        recommendationsTable.push(newRec);
        return [{ insertId: newRec.id }];
    }

    return [[]];
};

const app = require('../server');

// Mock request / response simulator
function invoke({ method = 'GET', url = '/', body = null, session = {} }) {
    return new Promise((resolve) => {
        const req = new EventEmitter();
        req.method = method;
        req.url = url;
        req.originalUrl = url;
        req.headers = { 'content-type': 'application/json' };
        req.body = body || {};
        req.session = session;

        const resHeaders = {};
        let statusCode = 200;

        const res = new EventEmitter();
        res.statusCode = 200;
        res.setHeader = (name, val) => { resHeaders[name.toLowerCase()] = val; };
        res.getHeader = (name) => resHeaders[name.toLowerCase()];
        res.status = (code) => { statusCode = code; res.statusCode = code; return res; };
        res.json = (data) => { resolve({ status: statusCode, headers: resHeaders, body: data, session: req.session }); };
        res.send = (data) => { resolve({ status: statusCode, headers: resHeaders, body: data, session: req.session }); };
        res.redirect = (url) => { statusCode = 302; resHeaders['location'] = url; resolve({ status: 302, headers: resHeaders, redirectUrl: url, session: req.session }); };
        res.clearCookie = (name) => { resHeaders['clear-cookie'] = name; };

        app.handle(req, res, (err) => {
            if (err) resolve({ status: 500, error: err });
            else resolve({ status: 404, body: 'Not found' });
        });
    });
}

async function runDashboardTests() {
    console.log('\n======================================================');
    console.log('🧪 SkillTrack Dashboard & Job Profile Selection Suite');
    console.log('======================================================\n');

    let passed = 0;
    let failed = 0;

    async function test(name, fn) {
        try {
            await fn();
            console.log(`  ✅ PASS: ${name}`);
            passed++;
        } catch (err) {
            console.error(`  ❌ FAIL: ${name}`);
            console.error(`     Reason: ${err.message}`);
            failed++;
        }
    }

    // Test 1: Unauthenticated access blocked on /api/dashboard/summary
    await test('1. Blocks unauthenticated access to /api/dashboard/summary (401)', async () => {
        const res = await invoke({
            method: 'GET',
            url: '/api/dashboard/summary',
            session: {}
        });
        assert.strictEqual(res.status, 401);
        assert.strictEqual(res.body.success, false);
    });

    // Test 2: Unauthenticated access to /dashboard.html redirected to /login.html
    await test('2. Redirects unauthenticated access from /dashboard.html to /login.html', async () => {
        const res = await invoke({
            method: 'GET',
            url: '/dashboard.html',
            session: {}
        });
        assert.strictEqual(res.status, 302);
        assert.strictEqual(res.redirectUrl, '/login.html');
    });

    // Test 3: Unauthenticated access to /profiles.html redirected to /login.html
    await test('3. Redirects unauthenticated access from /profiles.html to /login.html', async () => {
        const res = await invoke({
            method: 'GET',
            url: '/profiles.html',
            session: {}
        });
        assert.strictEqual(res.status, 302);
        assert.strictEqual(res.redirectUrl, '/login.html');
    });

    // Test 4: Unauthenticated access to /assessment.html redirected to /login.html
    await test('4. Redirects unauthenticated access from /assessment.html to /login.html', async () => {
        const res = await invoke({
            method: 'GET',
            url: '/assessment.html',
            session: {}
        });
        assert.strictEqual(res.status, 302);
        assert.strictEqual(res.redirectUrl, '/login.html');
    });

    // Authenticated session
    const authenticatedSession = {
        user: { id: 1, full_name: 'Karan Dimri', email: 'karan.dimri@dbuu.ac.in' }
    };

    // Test 5: Returns the four requested job profiles from database
    await test('5. Retrieves the four required job profiles (Java, Python, React, Full Stack)', async () => {
        const res = await invoke({
            method: 'GET',
            url: '/api/dashboard/profiles',
            session: authenticatedSession
        });
        assert.strictEqual(res.status, 200);
        assert.strictEqual(res.body.success, true);
        assert.strictEqual(res.body.profiles.length, 4);

        const titles = res.body.profiles.map(p => p.title);
        assert.ok(titles.includes('Java Developer'), 'Must contain Java Developer');
        assert.ok(titles.includes('Python Developer'), 'Must contain Python Developer');
        assert.ok(titles.includes('React Developer'), 'Must contain React Developer');
        assert.ok(titles.includes('Full Stack Developer'), 'Must contain Full Stack Developer');

        // Check required fields for each profile
        res.body.profiles.forEach(p => {
            assert.ok(p.title, 'Profile must have title');
            assert.ok(p.description, 'Profile must have description');
            assert.ok(p.skills, 'Profile must have skills');
            assert.ok(p.slug, 'Profile must have slug');
        });
    });

    // Test 6: Allows student to select a profile and saves it to MySQL
    await test('6. Saves selected job profile to MySQL for logged-in student', async () => {
        const res = await invoke({
            method: 'POST',
            url: '/api/dashboard/select-profile',
            body: { profileSlug: 'react-developer' },
            session: authenticatedSession
        });
        assert.strictEqual(res.status, 200);
        assert.strictEqual(res.body.success, true);
        assert.strictEqual(res.body.profile.slug, 'react-developer');
        assert.strictEqual(res.body.profile.title, 'React Developer');
        assert.strictEqual(usersTable[0].selected_profile_id, 3);
        assert.strictEqual(authenticatedSession.user.selected_profile_id, 3);
    });

    // Test 7: Returns redirect URL to corresponding assessment
    await test('7. Returns corresponding assessment redirect URL upon profile selection', async () => {
        const res = await invoke({
            method: 'POST',
            url: '/api/dashboard/select-profile',
            body: { profileSlug: 'react-developer' },
            session: authenticatedSession
        });
        assert.strictEqual(res.status, 200);
        assert.strictEqual(res.body.redirectUrl, '/assessment.html?profile=react-developer');
    });

    // Test 8: Dashboard summary includes student selectedProfile
    await test('8. Dashboard summary returns student selectedProfile from MySQL', async () => {
        const res = await invoke({
            method: 'GET',
            url: '/api/dashboard/summary',
            session: authenticatedSession
        });
        assert.strictEqual(res.status, 200);
        assert.strictEqual(res.body.success, true);
        assert.ok(res.body.selectedProfile !== null);
        assert.strictEqual(res.body.selectedProfile.title, 'React Developer');
        assert.strictEqual(res.body.student.selected_profile_id, 3);
    });

    // Test 9: Completing assessment updates history, latest score, and recommendations
    await test('9. Assessment submission records score and generates topic gap recommendations', async () => {
        const postRes = await invoke({
            method: 'POST',
            url: '/api/dashboard/demo-assessment',
            body: { profileSlug: 'react-developer' },
            session: authenticatedSession
        });
        assert.strictEqual(postRes.status, 200);
        assert.strictEqual(postRes.body.success, true);

        const summaryRes = await invoke({
            method: 'GET',
            url: '/api/dashboard/summary',
            session: authenticatedSession
        });
        assert.strictEqual(summaryRes.status, 200);
        assert.strictEqual(summaryRes.body.assessments.length, 1);
        assert.strictEqual(summaryRes.body.latestAssessment.profile_name, 'React Developer');
        assert.ok(summaryRes.body.skills.strongest.length > 0);
        assert.ok(summaryRes.body.skills.weakest.length > 0);
        assert.ok(summaryRes.body.recommendations.length > 0);
    });

    // Test 10: Retrieve 10 curated assessment questions for a profile
    await test('10. Retrieves exactly 10 questions with topics and options for a profile', async () => {
        const res = await invoke({
            method: 'GET',
            url: '/api/dashboard/assessment-questions?profile=java-developer',
            session: authenticatedSession
        });
        assert.strictEqual(res.status, 200);
        assert.strictEqual(res.body.success, true);
        assert.ok(res.body.data);
        assert.strictEqual(res.body.data.totalQuestions, 10);
        assert.strictEqual(res.body.data.questions.length, 10);
        assert.strictEqual(res.body.data.title, 'Java Developer');
        // Ensure options exist and correct answers are not exposed in questions payload
        res.body.data.questions.forEach(q => {
            assert.ok(q.topic);
            assert.ok(q.question);
            assert.strictEqual(q.options.length, 4);
            assert.strictEqual(q.correct, undefined);
        });
    });

    // Test 11: Real answer submission evaluates topic percentages and updates student status & stream
    await test('11. Evaluates assessment answers, generates topic percentages, and updates student status & stream', async () => {
        // Answers for Java: 8 correct, 2 incorrect -> 80%
        const answers = {
            'java-1': 1, // correct
            'java-2': 1, // correct
            'java-3': 1, // correct
            'java-4': 2, // correct
            'java-5': 2, // correct
            'java-6': 2, // correct
            'java-7': 1, // correct
            'java-8': 1, // correct
            'java-9': 0, // incorrect (correct is 2)
            'java-10': 0 // incorrect (correct is 1)
        };

        const postRes = await invoke({
            method: 'POST',
            url: '/api/dashboard/submit-assessment',
            body: { profileSlug: 'java-developer', answers },
            session: authenticatedSession
        });
        assert.strictEqual(postRes.status, 200);
        assert.strictEqual(postRes.body.success, true);
        assert.strictEqual(postRes.body.result.totalQuestions, 10);
        assert.strictEqual(postRes.body.result.correctAnswers, 8);
        assert.strictEqual(postRes.body.result.scorePercentage, 80.0);
        assert.strictEqual(postRes.body.result.readinessStatus, 'Industry Ready (Distinction)');
        assert.ok(Array.isArray(postRes.body.result.topicBreakdown));
        assert.strictEqual(postRes.body.result.topicBreakdown.length, 5);

        // Verify topic percentages
        const algoTopic = postRes.body.result.topicBreakdown.find(t => t.topic === 'Algorithms & Data Structures');
        assert.ok(algoTopic);
        assert.strictEqual(algoTopic.total, 2);
        assert.strictEqual(algoTopic.correct, 0);
        assert.strictEqual(algoTopic.scorePercentage, 0.0);
        assert.strictEqual(algoTopic.status, 'Needs Improvement');

        const oopTopic = postRes.body.result.topicBreakdown.find(t => t.topic === 'Java Core & OOP');
        assert.ok(oopTopic);
        assert.strictEqual(oopTopic.total, 2);
        assert.strictEqual(oopTopic.correct, 2);
        assert.strictEqual(oopTopic.scorePercentage, 100.0);
        assert.strictEqual(oopTopic.status, 'Strong');

        // Check updated dashboard summary reflecting completedStreams & student status
        const summaryRes = await invoke({
            method: 'GET',
            url: '/api/dashboard/summary',
            session: authenticatedSession
        });
        assert.strictEqual(summaryRes.status, 200);
        assert.ok(summaryRes.body.student.assessment_status.includes('Industry Ready'));
        assert.strictEqual(summaryRes.body.student.current_stream, 'Java Developer');
        assert.ok(summaryRes.body.completedStreams.length >= 1);
        const javaStream = summaryRes.body.completedStreams.find(s => s.profile_name === 'Java Developer');
        assert.ok(javaStream);
        assert.strictEqual(javaStream.bestScore, 80.0);
    });

    console.log('\n------------------------------------------------------');
    console.log(`Results: ${passed} passed, ${failed} failed`);
    console.log('------------------------------------------------------\n');

    if (failed > 0) {
        process.exit(1);
    }
}

runDashboardTests().catch(err => {
    console.error('Fatal test error:', err);
    process.exit(1);
});
