const { Errors } = require('../utils/AppError');

const authorizeRole = (...allowedRoles) => {
    return (req, res, next) => {
        if (!req.user) {
            return next(Errors.authRequired());
        }

        if (!allowedRoles.includes(req.user.role)) {
            return next(Errors.forbidden());
        }

        next();
    };
};

module.exports = authorizeRole;