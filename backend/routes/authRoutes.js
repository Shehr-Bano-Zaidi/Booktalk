
const express = require('express');
const router = express.Router();

const { register, login } = require('../controllers/authController');

// Registration route
router.post('/register', register);

// Login route
router.post('/login', login);

router.post('/logout', (req, res) => {
    req.session.destroy((err) => {
        if (err) {
            return res.status(500).json({
                message: 'Logout failed'
            });
        }

        res.clearCookie('connect.sid');
        res.json({ message: 'Logout successful' });
    });
});

router.get('/me', async (req,res)=>{
 const user=req.session.userId ? (await require('../config/schema').q('SELECT id,username,email,role FROM Users WHERE id=?',[req.session.userId])).rows[0] : null;
 res.json({user:user||null});
});
module.exports=router;
