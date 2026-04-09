const express = require('express');
const session = require('express-session');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

// Utility function to hash passwords
function hashPassword(password) {
    return crypto.createHash('sha256').update(password).digest('hex');
}

const app = express();
const PORT = 3000;

// Middleware to parse JSON and form data
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static('public'));

// Session Middleware
app.use(session({
    secret: 'mss-university-secure-key',
    resave: false,
    saveUninitialized: false,
    cookie: { 
        secure: false, // Set to true if using HTTPS
        maxAge: 1000 * 60 * 60 * 24 // 1 day
    }
}));

// Initialize SQLite database
const sqlite3 = require('sqlite3').verbose();
const dataDir = path.join(__dirname, 'data');
if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir);
}

const dbPath = path.join(dataDir, 'database.sqlite');
const db = new sqlite3.Database(dbPath, (err) => {
    if (err) {
        console.error('Error opening database', err.message);
    } else {
        console.log('Connected to the SQLite database.');
        // Create table supporting all form fields
        db.run(`CREATE TABLE IF NOT EXISTS submissions (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            formType TEXT NOT NULL,
            name TEXT,
            email TEXT,
            phone TEXT,
            subject TEXT,
            message TEXT,
            desired_course TEXT,
            education TEXT,
            submittedAt TEXT,
            ip TEXT
        )`);
        
        // Create users table for authentication
        db.run(`CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            email TEXT UNIQUE NOT NULL,
            password TEXT NOT NULL,
            role TEXT NOT NULL DEFAULT 'student',
            createdAt TEXT
        )`);
        
        // Create enrollments table
        db.run(`CREATE TABLE IF NOT EXISTS enrollments (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            userId INTEGER NOT NULL,
            courseName TEXT NOT NULL,
            status TEXT NOT NULL DEFAULT 'Active',
            enrolledAt TEXT NOT NULL,
            FOREIGN KEY(userId) REFERENCES users(id)
        )`);

        // Create announcements table
        db.run(`CREATE TABLE IF NOT EXISTS announcements (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            title TEXT NOT NULL,
            content TEXT NOT NULL,
            postedBy TEXT NOT NULL DEFAULT 'Admin',
            postedAt TEXT NOT NULL
        )`);
    }
});

// API endpoint to submit form data
app.post('/api/submit', (req, res) => {
    const formData = req.body;
    const submittedAt = new Date().toISOString();
    const ip = req.ip;
    
    const stmt = db.prepare(`INSERT INTO submissions (
        formType, name, email, phone, subject, message, desired_course, education, submittedAt, ip
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`);

    stmt.run([
        formData.formType || 'unknown',
        formData.name || null,
        formData.email || null,
        formData.phone || null,
        formData.subject || null,
        formData.message || formData.comment || null, // map blog 'comment' to 'message'
        formData.desired_course || null,
        formData.education || null,
        submittedAt,
        ip
    ], function(err) {
        if (err) {
            console.error('Error saving submission:', err.message);
            return res.status(500).json({ 
                success: false, 
                message: 'Error saving your information. Please try again.' 
            });
        }
        console.log(`New submission received from ${formData.name || 'Anonymous'}`);
        res.json({ 
            success: true, 
            message: 'Your information has been saved successfully!',
            data: { id: this.lastID, ...formData }
        });
    });
    stmt.finalize();
});

// Middleware to check admin access
function requireAdmin(req, res, next) {
    if (req.session && req.session.user && req.session.user.role === 'admin') {
        next();
    } else {
        res.status(403).json({ success: false, message: 'Forbidden. Admin access required.' });
    }
}

// API endpoint to view all submissions (optional - for admin)
app.get('/api/submissions', requireAdmin, (req, res) => {
    db.all('SELECT * FROM submissions ORDER BY submittedAt DESC', [], (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(rows);
    });
});

// API endpoint to view submissions by type
app.get('/api/submissions/:type', requireAdmin, (req, res) => {
    db.all('SELECT * FROM submissions WHERE formType = ? ORDER BY submittedAt DESC', [req.params.type], (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(rows);
    });
});

// --- AUTHENTICATION ENDPOINTS ---

// Register User
app.post('/api/register', (req, res) => {
    const { name, email, password, role } = req.body;
    
    if (!name || !email || !password) {
        return res.status(400).json({ success: false, message: 'All fields are required.' });
    }

    const hashedPassword = hashPassword(password);
    const createdAt = new Date().toISOString();
    
    // Check if user already exists
    db.get('SELECT id FROM users WHERE email = ?', [email], (err, row) => {
        if (err) return res.status(500).json({ success: false, message: 'Database error.' });
        if (row) return res.status(409).json({ success: false, message: 'Email is already registered.' });
        
        // Insert new user
        const stmt = db.prepare('INSERT INTO users (name, email, password, role, createdAt) VALUES (?, ?, ?, ?, ?)');
        stmt.run([name, email, hashedPassword, role || 'student', createdAt], function(err) {
            if (err) {
                console.error('Registration error:', err.message);
                return res.status(500).json({ success: false, message: 'Registration failed. Please try again later.' });
            }
            // Set session data
            req.session.user = { id: this.lastID, name, email, role: role || 'student' };
            res.json({ success: true, message: 'Registration successful!', user: req.session.user });
        });
        stmt.finalize();
    });
});

// Login User
app.post('/api/login', (req, res) => {
    const { email, password, role } = req.body;

    if (!email || !password) {
        return res.status(400).json({ success: false, message: 'Email and password are required.' });
    }

    const hashedPassword = hashPassword(password);

    db.get('SELECT id, name, email, role FROM users WHERE email = ? AND password = ? AND role = ?', [email, hashedPassword, role], (err, user) => {
        if (err) return res.status(500).json({ success: false, message: 'Database error.' });
        
        if (!user) {
            return res.status(401).json({ success: false, message: 'Invalid credentials or wrong role selected.' });
        }
        
        // Set session data
        req.session.user = user;
        
        // Success
        res.json({ success: true, message: 'Login successful!', user });
    });
});

// Check Session Data
app.get('/api/user/session', (req, res) => {
    if (req.session && req.session.user) {
        res.json({ success: true, user: req.session.user });
    } else {
        res.status(401).json({ success: false, message: 'Not authenticated.' });
    }
});

// Logout User
app.post('/api/logout', (req, res) => {
    req.session.destroy((err) => {
        if (err) {
            return res.status(500).json({ success: false, message: 'Could not log out.' });
        }
        res.clearCookie('connect.sid'); // default cookie name for express-session
        return res.json({ success: true, message: 'Logged out successfully.' });
    });
});

// --- ENROLLMENTS ENDPOINTS ---

function requireAuth(req, res, next) {
    if (req.session && req.session.user) next();
    else res.status(401).json({ success: false, message: 'Not authenticated.' });
}

// Enroll in a Course
app.post('/api/enroll', requireAuth, (req, res) => {
    const { courseName } = req.body;
    if (!courseName) return res.status(400).json({ success: false, message: 'Course name is required.' });

    const userId = req.session.user.id;
    const enrolledAt = new Date().toISOString();

    // Check if already enrolled
    db.get('SELECT id FROM enrollments WHERE userId = ? AND courseName = ?', [userId, courseName], (err, row) => {
        if (err) return res.status(500).json({ success: false, message: 'Database error.' });
        if (row) return res.status(409).json({ success: false, message: 'You are already enrolled in this course.' });

        const stmt = db.prepare('INSERT INTO enrollments (userId, courseName, enrolledAt) VALUES (?, ?, ?)');
        stmt.run([userId, courseName, enrolledAt], function(err) {
            if (err) return res.status(500).json({ success: false, message: 'Enrollment failed.' });
            res.json({ success: true, message: 'Successfully enrolled!', enrollmentInfo: { id: this.lastID, courseName } });
        });
        stmt.finalize();
    });
});

// Get User Enrollments
app.get('/api/user/enrollments', requireAuth, (req, res) => {
    db.all('SELECT * FROM enrollments WHERE userId = ? ORDER BY enrolledAt DESC', [req.session.user.id], (err, rows) => {
        if (err) return res.status(500).json({ success: false, message: 'Database error.' });
        res.json({ success: true, enrollments: rows });
    });
});

// --- ANNOUNCEMENT ENDPOINTS ---

// Get all announcements
app.get('/api/announcements', (req, res) => {
    db.all('SELECT * FROM announcements ORDER BY postedAt DESC', [], (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ success: true, announcements: rows });
    });
});

// Post new announcement (Admin only)
app.post('/api/announcements', requireAdmin, (req, res) => {
    const { title, content } = req.body;
    if (!title || !content) return res.status(400).json({ success: false, message: 'Title and content are required.' });

    const postedBy = req.session.user.name;
    const postedAt = new Date().toISOString();

    const stmt = db.prepare('INSERT INTO announcements (title, content, postedBy, postedAt) VALUES (?, ?, ?, ?)');
    stmt.run([title, content, postedBy, postedAt], function(err) {
        if (err) return res.status(500).json({ success: false, message: 'Database error.' });
        res.json({ success: true, message: 'Announcement posted!', announcement: { id: this.lastID, title, content, postedBy, postedAt } });
    });
    stmt.finalize();
});

// Delete announcement (Admin only)
app.delete('/api/announcements/:id', requireAdmin, (req, res) => {
    const { id } = req.params;
    db.run('DELETE FROM announcements WHERE id = ?', [id], function(err) {
        if (err) return res.status(500).json({ success: false, message: 'Database error.' });
        res.json({ success: true, message: 'Announcement deleted.' });
    });
});

// Start the server
app.listen(PORT, () => {
    console.log(`\n=================================`);
    console.log(`🚀 Server is running!`);
    console.log(`=================================`);
    console.log(`📱 View your website: http://localhost:${PORT}`);
    console.log(`📊 View all submissions: http://localhost:${PORT}/api/submissions`);
    console.log(`📝 Contact form submissions: http://localhost:${PORT}/api/submissions/contact`);
    console.log(`💬 Blog comment submissions: http://localhost:${PORT}/api/submissions/blog_comment`);
    console.log(`=================================`);
    console.log(`Press Ctrl+C to stop the server\n`);
});