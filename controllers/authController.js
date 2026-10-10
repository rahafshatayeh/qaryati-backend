
const authService = require('../services/userService');
const jwt = require('jsonwebtoken');

const register = async (req, res, next) => {
    try {

        const user = await authService.registerUser(req.body);

        return res.status(201).json({
            message: 'User registered successfully',
            user: {
                id: user.id,
                username: user.username,
                email: user.email,
                role: user.role,
            },
        });
    } catch (error) {
        if (error.statusCode === 409) {
            return res.status(409).json({
                message: error.message,
            });
        }

        return next(error);
    }
};

const login = async (req, res, next) => {
    try {
        const user = await authService.loginUser(req.body);

        const token = jwt.sign(
            {
                userId: user.id,
                role: user.role,
            },
            process.env.JWT_SECRET,
            { expiresIn: '1h' }
        );

        return res.status(200).json({
            message: 'Login successful',
            token,
            user: {
                id: user.id,
                username: user.username,
                email: user.email,
                role: user.role,
            },
        });
    } catch (error) {
        if (error.statusCode === 401) {
            return res.status(401).json({
                message: error.message,
            });
        }

        return next(error);
    }
};

module.exports = {
    register,
    login,
};

