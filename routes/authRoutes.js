
const express = require('express');
const authController = require('../controllers/authController');
const validate = require('../middlewares/validate');
const authenticate = require('../middlewares/authMiddleware');
const { registerSchema, loginSchema } = require('../utils/authValidation');
const authorizeRole = require('../middlewares/authorizeRole');

const router = express.Router();

router.post('/register', validate(registerSchema), authController.register);
router.post('/login', validate(loginSchema), authController.login);
router.get('/me', authenticate, (req, res) => {
    return res.status(200).json({
        message: 'Authentication successful',
        user: req.user,
    });
});

router.get(
    '/admin-test',
    authenticate,
    authorizeRole('Admin'),
    (req, res) => {
        return res.status(200).json({
            message: 'Welcome, Admin!',
            user: req.user,
        });
    }
);


module.exports = router;
