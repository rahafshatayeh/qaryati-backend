const jwt = require('jsonwebtoken');
const { Errors } = require('../utils/AppError');

const authenticate = (req, res, next) => {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return next(Errors.authTokenRequired());
    }

    const token = authHeader.split(' ')[1];

    try {
        req.user = jwt.verify(token, process.env.JWT_SECRET);
        next();

    } catch (error) {
        return next(Errors.invalidToken());
    }
};

module.exports = authenticate;