const mysql = require('mysql2/promise');
require('dotenv').config();

// Create connection pool using environment variables
const pool = mysql.createPool({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'skilltrack_db',
    port: parseInt(process.env.DB_PORT, 10) || 3306,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});

// Helper function to initialize database and tables if they don't exist
async function initDatabase() {
    try {
        // First connect without specifying database to create database if not exists
        const connection = await mysql.createConnection({
            host: process.env.DB_HOST || 'localhost',
            user: process.env.DB_USER || 'root',
            password: process.env.DB_PASSWORD || '',
            port: parseInt(process.env.DB_PORT, 10) || 3306
        });

        await connection.query(`CREATE DATABASE IF NOT EXISTS \`${process.env.DB_NAME || 'skilltrack_db'}\`;`);
        await connection.end();

        // 1. Ensure users table exists
        await pool.query(`
            CREATE TABLE IF NOT EXISTS users (
                id INT AUTO_INCREMENT PRIMARY KEY,
                full_name VARCHAR(100) NOT NULL,
                email VARCHAR(150) NOT NULL UNIQUE,
                password_hash VARCHAR(255) NOT NULL,
                college_name VARCHAR(150) NOT NULL,
                course VARCHAR(100) NOT NULL,
                study_year VARCHAR(20) NOT NULL,
                selected_profile_id INT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
        `);

        // Add selected_profile_id column if users was created earlier without it
        try {
            await pool.query(`
                ALTER TABLE users ADD COLUMN selected_profile_id INT NULL;
            `);
        } catch (colErr) {
            // Ignore error if column already exists
        }

        // Add assessment_status column if missing
        try {
            await pool.query(`
                ALTER TABLE users ADD COLUMN assessment_status VARCHAR(100) DEFAULT 'Not Assessed';
            `);
        } catch (colErr) {
            // Ignore error if column already exists
        }

        // Add current_stream column if missing
        try {
            await pool.query(`
                ALTER TABLE users ADD COLUMN current_stream VARCHAR(100) NULL;
            `);
        } catch (colErr) {
            // Ignore error if column already exists
        }

        // 2. Ensure job_profiles table exists
        await pool.query(`
            CREATE TABLE IF NOT EXISTS job_profiles (
                id INT AUTO_INCREMENT PRIMARY KEY,
                slug VARCHAR(50) NOT NULL UNIQUE,
                title VARCHAR(100) NOT NULL,
                category VARCHAR(50) NOT NULL,
                description TEXT NOT NULL,
                icon VARCHAR(50) NOT NULL DEFAULT '💻',
                skills TEXT NOT NULL,
                question_count INT DEFAULT 15,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
        `);

        // 3. Ensure assessments table exists
        await pool.query(`
            CREATE TABLE IF NOT EXISTS assessments (
                id INT AUTO_INCREMENT PRIMARY KEY,
                user_id INT NOT NULL,
                profile_id INT NOT NULL,
                profile_name VARCHAR(100) NOT NULL,
                score_percentage DECIMAL(5,2) NOT NULL,
                total_questions INT NOT NULL,
                correct_answers INT NOT NULL,
                completed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
        `);

        // 4. Ensure assessment_skills table exists
        await pool.query(`
            CREATE TABLE IF NOT EXISTS assessment_skills (
                id INT AUTO_INCREMENT PRIMARY KEY,
                assessment_id INT NOT NULL,
                user_id INT NOT NULL,
                topic_name VARCHAR(100) NOT NULL,
                score_percentage DECIMAL(5,2) NOT NULL,
                status ENUM('Strong', 'Moderate', 'Needs Improvement') NOT NULL,
                FOREIGN KEY (assessment_id) REFERENCES assessments(id) ON DELETE CASCADE,
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
        `);

        // 5. Ensure recommendations table exists
        await pool.query(`
            CREATE TABLE IF NOT EXISTS recommendations (
                id INT AUTO_INCREMENT PRIMARY KEY,
                user_id INT NOT NULL,
                assessment_id INT NOT NULL,
                topic_name VARCHAR(100) NOT NULL,
                recommended_action TEXT NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
        `);

        // Seed or refresh the 4 required job profiles
        const requiredProfiles = [
            {
                slug: 'java-developer',
                title: 'Java Developer',
                category: 'Backend & Enterprise',
                description: 'Build enterprise-scale applications and robust backend systems using core Java, object-oriented paradigms, and algorithm optimization.',
                icon: '☕',
                skills: 'Java Fundamentals, OOP Concepts, Collections Framework, Exception Handling, Basic DSA',
                question_count: 10
            },
            {
                slug: 'python-developer',
                title: 'Python Developer',
                category: 'Scripting & Backend',
                description: 'Develop efficient scripts, web services, and modular applications leveraging Python paradigms, data structures, and algorithms.',
                icon: '🐍',
                skills: 'Python Core, OOP, Data Structures, Algorithms, Modules & Packages',
                question_count: 10
            },
            {
                slug: 'react-developer',
                title: 'React Developer',
                category: 'Frontend Engineering',
                description: 'Design responsive, modern single-page applications utilizing component hierarchy, React hooks, state management, and modern JavaScript.',
                icon: '⚛️',
                skills: 'HTML5 & CSS3, Modern JavaScript (ES6+), React Components & JSX, React Hooks (useState/useEffect), State Management',
                question_count: 10
            },
            {
                slug: 'full-stack-developer',
                title: 'Full Stack Developer',
                category: 'Full Stack Engineering',
                description: 'Deliver end-to-end web software integrating modern frontend user interfaces, backend REST APIs, and database persistence layers.',
                icon: '🚀',
                skills: 'Frontend UI (HTML/CSS/JS/React), Backend APIs (Node.js/Express.js), Databases (MySQL/MongoDB), RESTful Web Services',
                question_count: 10
            }
        ];

        for (const p of requiredProfiles) {
            await pool.query(`
                INSERT INTO job_profiles (slug, title, category, description, icon, skills, question_count)
                VALUES (?, ?, ?, ?, ?, ?, ?)
                ON DUPLICATE KEY UPDATE
                    title = VALUES(title),
                    category = VALUES(category),
                    description = VALUES(description),
                    icon = VALUES(icon),
                    skills = VALUES(skills),
                    question_count = VALUES(question_count);
            `, [p.slug, p.title, p.category, p.description, p.icon, p.skills, p.question_count]);
        }

        // Remove any legacy profiles that do not have a generated question bank
        const activeSlugs = requiredProfiles.map(p => p.slug);
        const placeholders = activeSlugs.map(() => '?').join(', ');
        await pool.query(`DELETE FROM job_profiles WHERE slug NOT IN (${placeholders})`, activeSlugs);
        await pool.query('UPDATE users SET selected_profile_id = NULL WHERE selected_profile_id IS NOT NULL AND selected_profile_id NOT IN (SELECT id FROM job_profiles)');

        console.log('✅ MySQL Database & all tables initialized successfully (4 job profiles synchronized).');
    } catch (err) {
        console.error('⚠️ Database initialization warning:', err.message);
        console.error('👉 Ensure your MySQL service (e.g., XAMPP MySQL) is running on port ' + (process.env.DB_PORT || 3306));
    }
}

module.exports = {
    pool,
    initDatabase
};
