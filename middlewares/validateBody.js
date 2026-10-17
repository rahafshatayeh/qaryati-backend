const { AppError } = require('../utils/AppError');

const validateBody = (schema) => (req, res, next) => {
    const result = schema.safeParse(req.body);

    if (!result.success) {
        return next(
            new AppError(
                400,
                'VALIDATION_FAILED',
                'Validation failed',
                result.error.issues.map((issue) => ({
                    field: issue.path.join('.'),
                    message: issue.message,
                }))
            )
        );
    }

    req.body = result.data;
    next();
};

module.exports = validateBody;