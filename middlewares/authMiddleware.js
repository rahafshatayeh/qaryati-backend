const jwt = require('jsonwebtoken');
const { Errors } = require('../utils/AppError');
const { jwtSecret } = require('../config');

const authenticate = (req, res, next) => {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return next(Errors.authTokenRequired());
    }

    const token = authHeader.split(' ')[1];

    try {
        req.user = jwt.verify(token, jwtSecret);
        next();
    } catch (error) {
        return next(Errors.invalidToken());
    }
};

module.exports = authenticate;