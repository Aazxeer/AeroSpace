
require('dotenv').config();
const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const cors = require('cors');
const bodyParser = require('body-parser');
const crypto = require('crypto');
const nodemailer = require('nodemailer');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = 3000;
const SECRET_KEY = process.env.SECRET_KEY || 'your-secret-key'; // Use environment variable in production

app.use(cors());
app.use(bodyParser.json());

// Serve static files
app.use(express.static(__dirname));

// Serve static files from uploads directory
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

const db = new sqlite3.Database('./users.db', (err) => {
    if (err) {
        console.error('Error opening database:', err.message);
    } else {
        console.log('Connected to SQLite database.');
        db.run(`CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            username TEXT UNIQUE,
            email TEXT UNIQUE,
            password TEXT,
            email_verified INTEGER DEFAULT 0,
            verification_token TEXT,
            profilePicUrl TEXT DEFAULT '',
            backgroundPicUrl TEXT DEFAULT ''
        )`);
    }
});


// Setup nodemailer transporter for Ethereal (testing)
let transporter;
(async () => {
    const testAccount = await nodemailer.createTestAccount();
    transporter = nodemailer.createTransport({
        host: 'smtp.ethereal.email',
        port: 587,
        secure: false,
        auth: {
            user: testAccount.user,
            pass: testAccount.pass
        }
    });
    console.log('Ethereal test account created:', testAccount);
})();

// Register endpoint with email verification
app.post('/register', async (req, res) => {
    const { username, email, password } = req.body;
    if (!username || !email || !password) {
        return res.status(400).json({ message: 'All fields are required' });
    }

    try {
        const hashedPassword = await bcrypt.hash(password, 10);
        const verificationToken = crypto.randomBytes(32).toString('hex');

        db.run('INSERT INTO users (username, email, password, verification_token) VALUES (?, ?, ?, ?)', [username, email, hashedPassword, verificationToken], function(err) {
            if (err) {
                if (err.message.includes('UNIQUE constraint failed')) {
                    return res.status(400).json({ message: 'Username or email already exists' });
                }
                return res.status(500).json({ message: 'Database error' });
            }

            // Send verification email
            const verificationUrl = `http://localhost:${PORT}/verify-email?token=${verificationToken}`;
            const mailOptions = {
                from: process.env.EMAIL_USER,
                to: email,
                subject: 'Verify your email',
                html: `<p>Please click the link below to verify your email:</p><a href="${verificationUrl}">${verificationUrl}</a>`
            };

            transporter.sendMail(mailOptions, (error, info) => {
                if (error) {
                    console.error('Error sending email:', error);
                    return res.status(500).json({ message: 'Error sending verification email' });
                }
                console.log('Preview URL: %s', nodemailer.getTestMessageUrl(info));
                res.status(201).json({ message: 'User registered successfully. Please check your email to verify your account. Preview URL logged in console.' });
            });
        });
    } catch (error) {
        res.status(500).json({ message: 'Server error' });
    }
});

// Email verification endpoint
app.get('/verify-email', (req, res) => {
    const { token } = req.query;
    if (!token) {
        return res.status(400).send('Verification token is missing');
    }

    db.get('SELECT * FROM users WHERE verification_token = ?', [token], (err, user) => {
        if (err) {
            return res.status(500).send('Database error');
        }
        if (!user) {
            return res.status(400).send('Invalid verification token');
        }
        if (user.email_verified) {
            return res.send('Email already verified');
        }

        db.run('UPDATE users SET email_verified = 1, verification_token = NULL WHERE id = ?', [user.id], (updateErr) => {
            if (updateErr) {
                return res.status(500).send('Database error');
            }
            res.send('Email verified successfully. You can now log in.');
        });
    });
});

// Login endpoint with email verification check
app.post('/login', (req, res) => {
    const { email, password } = req.body;
    if (!email || !password) {
        return res.status(400).json({ message: 'Email and password are required' });
    }

    db.get('SELECT * FROM users WHERE email = ?', [email], async (err, user) => {
        if (err) {
            return res.status(500).json({ message: 'Database error' });
        }
        if (!user) {
            return res.status(400).json({ message: 'Invalid email or password' });
        }

        if (!user.email_verified) {
            return res.status(403).json({ message: 'Please verify your email before logging in' });
        }

        const isPasswordValid = await bcrypt.compare(password, user.password);
        if (!isPasswordValid) {
            return res.status(400).json({ message: 'Invalid email or password' });
        }

        const token = jwt.sign({ id: user.id, username: user.username }, SECRET_KEY, { expiresIn: '1h' });
        res.json({ message: 'Login successful', token, username: user.username });
    });
});

// Middleware to verify JWT
const verifyToken = (req, res, next) => {
    const token = req.headers['authorization'];
    if (!token) {
        return res.status(403).json({ message: 'No token provided' });
    }

    jwt.verify(token, SECRET_KEY, (err, decoded) => {
        if (err) {
            return res.status(401).json({ message: 'Invalid token' });
        }
        req.user = decoded;
        next();
    });
};

// Multer setup for file uploads
const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        const uploadDir = path.join(__dirname, 'uploads');
        if (!fs.existsSync(uploadDir)) {
            fs.mkdirSync(uploadDir);
        }
        cb(null, uploadDir);
    },
    filename: function (req, file, cb) {
        const ext = path.extname(file.originalname);
        const filename = req.user.id + '-' + Date.now() + ext;
        cb(null, filename);
    }
});
const upload = multer({ storage: storage });

// Get profile endpoint
app.get('/profile', verifyToken, (req, res) => {
    console.log('GET /profile called for user:', req.user.id);
    const userId = req.user.id;
    db.get('SELECT username, email, profilePicUrl FROM users WHERE id = ?', [userId], (err, user) => {
        if (err) {
            console.error('Database error:', err);
            return res.status(500).json({ message: 'Database error' });
        }
        if (!user) {
            console.log('User not found');
            return res.status(404).json({ message: 'User not found' });
        }
        console.log('Profile data:', user);
        res.json(user);
    });
});

// Profile update endpoint
app.put('/profile', verifyToken, upload.single('profilePic'), async (req, res) => {
    const userId = req.user.id;
    const { username, password } = req.body;
    const profilePic = req.file;

    if (!username && !password && !profilePic) {
        return res.status(400).json({ message: 'At least one field (username, password, or profile picture) must be provided' });
    }

    try {
        let updateFields = [];
        let updateValues = [];

        if (username) {
            updateFields.push('username = ?');
            updateValues.push(username);
        }

        if (password) {
            const hashedPassword = await bcrypt.hash(password, 10);
            updateFields.push('password = ?');
            updateValues.push(hashedPassword);
        }

        if (profilePic) {
            const profilePicUrl = '/uploads/' + profilePic.filename;
            updateFields.push('profilePicUrl = ?');
            updateValues.push(profilePicUrl);
        }

        updateValues.push(userId);

        const sql = `UPDATE users SET ${updateFields.join(', ')} WHERE id = ?`;

        db.run(sql, updateValues, function(err) {
            if (err) {
                if (err.message.includes('UNIQUE constraint failed')) {
                    return res.status(400).json({ message: 'Username already exists' });
                }
                return res.status(500).json({ message: 'Database error' });
            }
            res.json({ message: 'Profile updated successfully' });
        });
    } catch (error) {
        res.status(500).json({ message: 'Server error' });
    }
});

// Protected route example
app.get('/protected', verifyToken, (req, res) => {
    res.json({ message: `Hello ${req.user.username}, this is a protected route!` });
});

app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
});
