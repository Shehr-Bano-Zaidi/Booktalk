const db = require('../config/database');
const bcrypt = require('bcrypt');

// REGISTER USER
const register = async (req, res) => {
    const { username, email, password } = req.body;

    if (typeof username !== 'string' || typeof email !== 'string' || typeof password !== 'string' || !username.trim() || !email.includes('@')) {
        return res.status(400).json({
            message: 'All fields are required'
        });
    }

    if (password.length < 6 || Buffer.byteLength(password)>72) {
        return res.status(400).json({
            message: 'Password must be 6–72 bytes'
        });
    }

    try {
        const hashedPassword = await bcrypt.hash(password, 10);

        const result = await db.execute({
            sql: `INSERT INTO Users (username, email, password) VALUES (?, ?, ?)`,
            args: [username.trim(), email.trim().toLowerCase(), hashedPassword]
        });

        res.status(201).json({
            message: 'Registration successful',
            userId: Number(result.lastInsertRowid)
        });
    } catch (error) {
        console.error('REGISTER ERROR:', error);

        if (error.message && error.message.includes('UNIQUE')) {
            return res.status(409).json({
                message: 'Email already registered'
            });
        }

        res.status(500).json({
            message: 'Registration failed'
        });
    }
};

// LOGIN USER
const login = async (req, res) => {
    const { email, password } = req.body;

    if (typeof email !== 'string' || typeof password !== 'string' || !email || !password) {
        return res.status(400).json({
            message: 'Email and password are required'
        });
    }

    try {
        const result = await db.execute({
            sql: `SELECT * FROM Users WHERE email = ?`,
            args: [email.trim().toLowerCase()]
        });

        const user = result.rows[0];

        if (!user) {
            return res.status(401).json({
                message: 'Invalid email or password'
            });
        }

        const isMatch = await bcrypt.compare(password, user.password);

        if (!isMatch) {
            return res.status(401).json({
                message: 'Invalid email or password'
            });
        }

        await new Promise((resolve,reject)=>req.session.regenerate(err=>err?reject(err):resolve()));
        req.session.userId = Number(user.id);

        res.json({
            message: 'Login successful',
            user: {
                id: Number(user.id),
                username: user.username,
                email: user.email, role: user.role
            }
        });
    }     
    catch (error) {
        console.error('LOGIN ERROR:', error);
        res.status(500).json({
            message: 'Database error'
        });
    }
};

module.exports = { register, login };
