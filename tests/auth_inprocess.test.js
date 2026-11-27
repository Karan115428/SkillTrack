// SkillTrack - In-Process Unit & Integration Tests (No Network Sockets Required)
const assert = require('assert');
const { EventEmitter } = require('events');

// In-memory test store
const usersTable = [];
let nextId = 1;

// Override DB pool.query with mock
const db = require('../db');
db.pool.query = async (sql, values = []) => {
    const cleanSql = sql.replace(/\s+/g, ' ').trim();

    if (cleanSql.includes('SELECT id FROM users WHERE email = ?')) {
        const email = values[0];
        const found = usersTable.filter(u => u.email === email);
        return [found];
    }

    if (cleanSql.includes('INSERT INTO users')) {
        const [full_name, email, password_hash, college_name, course, study_year] = values;
        const newUser = {
            id: nextId++,
            full_name,
            email,
            password_hash,
            college_name,
            course,
            study_year,
            created_at: new Date()
        };
        usersTable.push(newUser);
        return [{ insertId: newUser.id, affectedRows: 1 }];
    }

    if (cleanSql.includes('SELECT id, full_name, email, password_hash')) {
        const email = values[0];
        const found = usersTable.filter(u => u.email === email);
        return [found];
    }

    return [[]];
};

const app = require('../server');

// Mock request / response simulator for Express
function invoke({ method = 'GET', url = '/', body = null, session = {} }) {
    return new Promise((resolve) => {
        const req = new EventEmitter();
        req.method = method;
        req.url = url;
        req.originalUrl = url;
        req.headers = {
            'content-type': 'application/json'
        };
        req.body = body || {};
        req.session = session;

        const resHeaders = {};
        let statusCode = 200;
        let responseBody = '';

        const res = new EventEmitter();
        res.statusCode = 200;
        res.setHeader = (name, val) => {
            resHeaders[name.toLowerCase()] = val;
        };
        res.getHeader = (name) => resHeaders[name.toLowerCase()];
        res.status = (code) => {
            statusCode = code;
            res.statusCode = code;
            return res;
        };
        res.json = (data) => {
            responseBody = data;
            resolve({ status: statusCode, headers: resHeaders, body: data, session: req.session });
        };
        res.send = (data) => {
            responseBody = data;
            resolve({ status: statusCode, headers: resHeaders, body: data, session: req.session });
        };
        res.redirect = (url) => {
            statusCode = 302;
            resHeaders['location'] = url;
            resolve({ status: 302, headers: resHeaders, redirectUrl: url, session: req.session });
        };
        res.clearCookie = (name) => {
            resHeaders['clear-cookie'] = name;
        };

        // Pass to Express
        app.handle(req, res, (err) => {
            if (err) {
                resolve({ status: 500, error: err });
            } else {
                resolve({ status: 404, body: 'Not found' });
            }
        });
    });
}

async function runTests() {
    console.log('\n======================================================');
    console.log('🧪 SkillTrack Automated Authentication Test Suite');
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

    let sharedSession = {};

    // Test 1: Validate required fields
    await test('1. Rejects registration when full name is missing', async () => {
        const res = await invoke({
            method: 'POST',
            url: '/api/register',
            body: {
                fullName: '',
                email: 'karan@dbuu.ac.in',
                password: 'password123',
                confirmPassword: 'password123',
                collegeName: 'Dev Bhoomi Uttarakhand University',
                course: 'B.Tech CSE',
                studyYear: '4th Year'
            }
        });
        assert.strictEqual(res.status, 400);
        assert.strictEqual(res.body.success, false);
        assert.strictEqual(res.body.field, 'fullName');
    });

    // Test 2: Validate password match
    await test('2. Rejects registration when passwords do not match', async () => {
        const res = await invoke({
            method: 'POST',
            url: '/api/register',
            body: {
                fullName: 'Karan Dimri',
                email: 'karan@dbuu.ac.in',
                password: 'password123',
                confirmPassword: 'wrongPassword',
                collegeName: 'Dev Bhoomi Uttarakhand University',
                course: 'B.Tech CSE',
                studyYear: '4th Year'
            }
        });
        assert.strictEqual(res.status, 400);
        assert.strictEqual(res.body.success, false);
        assert.strictEqual(res.body.field, 'confirmPassword');
    });

    // Test 3: Validate password min length
    await test('3. Rejects registration when password is shorter than 6 characters', async () => {
        const res = await invoke({
            method: 'POST',
            url: '/api/register',
            body: {
                fullName: 'Karan Dimri',
                email: 'karan@dbuu.ac.in',
                password: '123',
                confirmPassword: '123',
                collegeName: 'Dev Bhoomi Uttarakhand University',
                course: 'B.Tech CSE',
                studyYear: '4th Year'
            }
        });
        assert.strictEqual(res.status, 400);
        assert.strictEqual(res.body.success, false);
        assert.strictEqual(res.body.field, 'password');
    });

    // Test 4: Successful registration with bcrypt hash
    await test('4. Successfully registers student and hashes password with bcrypt', async () => {
        const res = await invoke({
            method: 'POST',
            url: '/api/register',
            body: {
                fullName: 'Karan Dimri',
                email: 'karan.dimri@dbuu.ac.in',
                password: 'SecurePassword123!',
                confirmPassword: 'SecurePassword123!',
                collegeName: 'Dev Bhoomi Uttarakhand University',
                course: 'B.Tech CSE',
                studyYear: '4th Year'
            }
        });
        assert.strictEqual(res.status, 201);
        assert.strictEqual(res.body.success, true);
        assert.strictEqual(usersTable.length, 1);
        assert.strictEqual(usersTable[0].full_name, 'Karan Dimri');
        assert.notStrictEqual(usersTable[0].password_hash, 'SecurePassword123!');
        assert.ok(usersTable[0].password_hash.startsWith('$2'), 'Must be a bcrypt hash');
    });

    // Test 5: Duplicate email check
    await test('5. Rejects duplicate registration with existing email (409 Conflict)', async () => {
        const res = await invoke({
            method: 'POST',
            url: '/api/register',
            body: {
                fullName: 'Duplicate Karan',
                email: 'karan.dimri@dbuu.ac.in',
                password: 'SecurePassword123!',
                confirmPassword: 'SecurePassword123!',
                collegeName: 'Dev Bhoomi Uttarakhand University',
                course: 'B.Tech CSE',
                studyYear: '4th Year'
            }
        });
        assert.strictEqual(res.status, 409);
        assert.strictEqual(res.body.success, false);
        assert.strictEqual(res.body.field, 'email');
    });

    // Test 6: Login with incorrect password
    await test('6. Rejects login with incorrect password (401 Unauthorized)', async () => {
        const res = await invoke({
            method: 'POST',
            url: '/api/login',
            body: {
                email: 'karan.dimri@dbuu.ac.in',
                password: 'IncorrectPassword'
            }
        });
        assert.strictEqual(res.status, 401);
        assert.strictEqual(res.body.success, false);
    });

    // Test 7: Login with non-existent email
    await test('7. Rejects login with non-existent email (401 Unauthorized)', async () => {
        const res = await invoke({
            method: 'POST',
            url: '/api/login',
            body: {
                email: 'unknown.user@dbuu.ac.in',
                password: 'AnyPassword'
            }
        });
        assert.strictEqual(res.status, 401);
        assert.strictEqual(res.body.success, false);
    });

    // Test 8: Successful login and session creation
    await test('8. Successfully logs in with registered credentials and initializes session', async () => {
        sharedSession = {
            cookie: { maxAge: null, expires: null }
        };
        const res = await invoke({
            method: 'POST',
            url: '/api/login',
            body: {
                email: 'karan.dimri@dbuu.ac.in',
                password: 'SecurePassword123!',
                rememberMe: true
            },
            session: sharedSession
        });
        assert.strictEqual(res.status, 200);
        assert.strictEqual(res.body.success, true);
        assert.ok(sharedSession.user, 'Session must contain authenticated user');
        assert.strictEqual(sharedSession.user.email, 'karan.dimri@dbuu.ac.in');
        assert.strictEqual(sharedSession.user.full_name, 'Karan Dimri');
    });

    // Test 9: Fetch authenticated user via /api/me
    await test('9. Retrieves authenticated student profile via /api/me', async () => {
        const res = await invoke({
            method: 'GET',
            url: '/api/me',
            session: sharedSession
        });
        assert.strictEqual(res.status, 200);
        assert.strictEqual(res.body.authenticated, true);
        assert.strictEqual(res.body.user.email, 'karan.dimri@dbuu.ac.in');
        assert.strictEqual(res.body.user.college_name, 'Dev Bhoomi Uttarakhand University');
        assert.strictEqual(res.body.user.course, 'B.Tech CSE');
        assert.strictEqual(res.body.user.study_year, '4th Year');
    });

    // Test 10: Unauthenticated access blocked
    await test('10. Blocks unauthenticated request to /api/me when no session exists', async () => {
        const res = await invoke({
            method: 'GET',
            url: '/api/me',
            session: {}
        });
        assert.strictEqual(res.status, 401);
        assert.strictEqual(res.body.authenticated, false);
    });

    // Test 11: Logout functionality
    await test('11. Successfully logs out student and clears session', async () => {
        sharedSession.destroy = (cb) => {
            delete sharedSession.user;
            cb(null);
        };
        const res = await invoke({
            method: 'POST',
            url: '/api/logout',
            session: sharedSession
        });
        assert.strictEqual(res.status, 200);
        assert.strictEqual(res.body.success, true);
        assert.strictEqual(sharedSession.user, undefined);
    });

    console.log('\n------------------------------------------------------');
    console.log(`Results: ${passed} passed, ${failed} failed`);
    console.log('------------------------------------------------------\n');

    if (failed > 0) {
        process.exit(1);
    }
}

runTests().catch(err => {
    console.error('Fatal test error:', err);
    process.exit(1);
});
