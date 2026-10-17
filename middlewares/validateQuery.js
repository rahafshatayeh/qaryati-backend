const { AppError } = require('../utils/AppError');

const validateQuery = (schema) => (req, res, next) => {
    const result = schema.safeParse(req.query);

    if (!result.success) {
        return next(
            new AppError(
                400,
                'VALIDATION_FAILED',
                'Invalid query parameters',
                result.error.issues.map((issue) => ({
                    field: issue.path.join('.'),
                    message: issue.message,
                }))
            )
        );
    }

    req.validated = { ...req.validated, query: result.data };
    next();
};

module.exports = validateQuery;