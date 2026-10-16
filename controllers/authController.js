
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
    }      catch (error) {
        return next(error);
    }
};

const login = async (req, res, next) => {
    try {
        const userAndToken = await authService.loginUser(req.body);



        return res.status(200).json({
            message: 'Login successful',
            token: userAndToken.token,
            user: {
                id: userAndToken.user.id,
                username: userAndToken.user.username,
                email: userAndToken.user.email,
                role: userAndToken.user.role,
            },
        });
        } catch (error) {
        return next(error);
    }
};


const changePassword = async (req, res, next) => {
    try {

        const result = await authService.changeUserPassword({
            userId: req.user.userId,
            currentPassword: req.body.currentPassword,
            newPassword: req.body.newPassword,
        });

        return res.status(200).json(result);

        } catch (error) {
        return next(error);
    }
};


module.exports = {
    register,
    login,
    changePassword,
};

