const { AppError } = require('../utils/AppError');

const validateParams = (schema) => (req, res, next) => {
    const result = schema.safeParse(req.params);

    if (!result.success) {
        return next(
            new AppError(
                400,
                'VALIDATION_FAILED',
                'Invalid path parameters',
                result.error.issues.map((issue) => ({
                    field: issue.path.join('.'),
                    message: issue.message,
                }))
            )
        );
    }

    req.validated = { ...req.validated, params: result.data };
    next();
};

module.exports = validateParams;