// SkillTrack - Automated Authentication Test Suite
const assert = require('assert');
const http = require('http');

// Setup in-memory mock storage for database queries during test execution
const usersTable = [];
let nextId = 1;

// Override DB pool.query with deterministic in-memory mock
const db = require('../db');
db.pool.query = async (sql, values = []) => {
    const cleanSql = sql.replace(/\s+/g, ' ').trim();

    // 1. SELECT id FROM users WHERE email = ?
    if (cleanSql.includes('SELECT id FROM users WHERE email = ?')) {
        const email = values[0];
        const found = usersTable.filter(u => u.email === email);
        return [found];
    }

    // 2. INSERT INTO users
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

    // 3. SELECT * FROM users WHERE email = ?
    if (cleanSql.includes('SELECT id, full_name, email, password_hash')) {
        const email = values[0];
        const found = usersTable.filter(u => u.email === email);
        return [found];
    }

    return [[]];
};

const app = require('../server');

// Helper to make HTTP requests and track session cookies
function request({ port, path, method = 'GET', headers = {}, body = null, cookie = '' }) {
    return new Promise((resolve, reject) => {
        const reqHeaders = { ...headers };
        let payload = null;

        if (body) {
            payload = JSON.stringify(body);
            reqHeaders['Content-Type'] = 'application/json';
            reqHeaders['Content-Length'] = Buffer.byteLength(payload);
        }

        if (cookie) {
            reqHeaders['Cookie'] = cookie;
        }

        const req = http.request({
            hostname: '127.0.0.1',
            port,
            path,
            method,
            headers: reqHeaders
        }, (res) => {
            let data = '';
            res.on('data', chunk => data += chunk);
            res.on('end', () => {
                let parsed = null;
                try {
                    parsed = JSON.parse(data);
                } catch {
                    parsed = data;
                }
                const setCookie = res.headers['set-cookie'];
                resolve({
                    status: res.statusCode,
                    headers: res.headers,
                    setCookie: setCookie ? setCookie[0].split(';')[0] : null,
                    body: parsed
                });
            });
        });

        req.on('error', reject);
        if (payload) req.write(payload);
        req.end();
    });
}

async function runTests() {
    console.log('\n======================================================');
    console.log('🧪 Starting SkillTrack Authentication Test Suite');
    console.log('======================================================\n');

    let passed = 0;
    let failed = 0;

    const server = http.createServer(app);
    await new Promise(res => server.listen(0, '127.0.0.1', res));
    const port = server.address().port;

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

    let sessionCookie = '';

    // Test 1: Field validation (Missing Fields)
    await test('1. Rejects registration with missing required fields', async () => {
        const res = await request({
            port,
            path: '/api/register',
            method: 'POST',
            body: {
                fullName: '',
                email: 'karan@example.com',
                password: 'password123',
                confirmPassword: 'password123'
            }
        });
        assert.strictEqual(res.status, 400);
        assert.strictEqual(res.body.success, false);
        assert.strictEqual(res.body.field, 'fullName');
    });

    // Test 2: Field validation (Password mismatch)
    await test('2. Rejects registration when passwords do not match', async () => {
        const res = await request({
            port,
            path: '/api/register',
            method: 'POST',
            body: {
                fullName: 'Karan Dimri',
                email: 'karan@example.com',
                password: 'password123',
                confirmPassword: 'differentPassword',
                collegeName: 'Dev Bhoomi Uttarakhand University',
                course: 'B.Tech CSE',
                studyYear: '4th Year'
            }
        });
        assert.strictEqual(res.status, 400);
        assert.strictEqual(res.body.success, false);
        assert.strictEqual(res.body.field, 'confirmPassword');
    });

    // Test 3: Password length validation
    await test('3. Rejects registration when password is less than 6 characters', async () => {
        const res = await request({
            port,
            path: '/api/register',
            method: 'POST',
            body: {
                fullName: 'Karan Dimri',
                email: 'karan@example.com',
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

    // Test 4: Successful Registration
    await test('4. Successfully registers student with valid credentials & hashes password', async () => {
        const res = await request({
            port,
            path: '/api/register',
            method: 'POST',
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
        assert.ok(res.body.userId);
        assert.strictEqual(usersTable.length, 1);
        assert.notStrictEqual(usersTable[0].password_hash, 'SecurePassword123!');
        assert.ok(usersTable[0].password_hash.startsWith('$2'));
    });

    // Test 5: Duplicate Email Rejection
    await test('5. Prevents duplicate registration with existing email', async () => {
        const res = await request({
            port,
            path: '/api/register',
            method: 'POST',
            body: {
                fullName: 'Karan Duplicate',
                email: 'karan.dimri@dbuu.ac.in',
                password: 'AnotherPassword456!',
                confirmPassword: 'AnotherPassword456!',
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
    await test('6. Rejects login attempt with incorrect password', async () => {
        const res = await request({
            port,
            path: '/api/login',
            method: 'POST',
            body: {
                email: 'karan.dimri@dbuu.ac.in',
                password: 'WrongPasswordXYZ'
            }
        });
        assert.strictEqual(res.status, 401);
        assert.strictEqual(res.body.success, false);
    });

    // Test 7: Login with non-existent email
    await test('7. Rejects login attempt with unregistered email', async () => {
        const res = await request({
            port,
            path: '/api/login',
            method: 'POST',
            body: {
                email: 'nonexistent@dbuu.ac.in',
                password: 'AnyPassword'
            }
        });
        assert.strictEqual(res.status, 401);
        assert.strictEqual(res.body.success, false);
    });

    // Test 8: Successful login and session cookie creation
    await test('8. Successfully logs in with correct credentials & issues session cookie', async () => {
        const res = await request({
            port,
            path: '/api/login',
            method: 'POST',
            body: {
                email: 'karan.dimri@dbuu.ac.in',
                password: 'SecurePassword123!',
                rememberMe: true
            }
        });
        assert.strictEqual(res.status, 200);
        assert.strictEqual(res.body.success, true);
        assert.ok(res.setCookie, 'Expected Set-Cookie header');
        sessionCookie = res.setCookie;
    });

    // Test 9: Authenticated session check via /api/me
    await test('9. Authenticated session fetches user details (/api/me)', async () => {
        const res = await request({
            port,
            path: '/api/me',
            method: 'GET',
            cookie: sessionCookie
        });
        assert.strictEqual(res.status, 200);
        assert.strictEqual(res.body.authenticated, true);
        assert.strictEqual(res.body.user.full_name, 'Karan Dimri');
        assert.strictEqual(res.body.user.email, 'karan.dimri@dbuu.ac.in');
        assert.strictEqual(res.body.user.college_name, 'Dev Bhoomi Uttarakhand University');
        assert.strictEqual(res.body.user.course, 'B.Tech CSE');
        assert.strictEqual(res.body.user.study_year, '4th Year');
    });

    // Test 10: Unauthenticated access without session
    await test('10. Blocks unauthenticated access to /api/me without cookie', async () => {
        const res = await request({
            port,
            path: '/api/me',
            method: 'GET'
        });
        assert.strictEqual(res.status, 401);
        assert.strictEqual(res.body.authenticated, false);
    });

    // Test 11: Logout functionality
    await test('11. Successfully terminates session on /api/logout', async () => {
        const res = await request({
            port,
            path: '/api/logout',
            method: 'POST',
            cookie: sessionCookie
        });
        assert.strictEqual(res.status, 200);
        assert.strictEqual(res.body.success, true);

        // Verification: checking /api/me after logout
        const verifyRes = await request({
            port,
            path: '/api/me',
            method: 'GET',
            cookie: sessionCookie
        });
        assert.strictEqual(verifyRes.status, 401);
    });

    server.close();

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
