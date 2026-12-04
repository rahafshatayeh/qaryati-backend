const { AppError } = require('../utils/AppError');
const logger = require('../utils/logger');

const notFoundHandler = (req, res, next) => {
  next(
    new AppError(404, 'ROUTE_NOT_FOUND', `Route ${req.originalUrl} not found`)
  );
};

// Express requires four parameters to recognize an error-handling middleware.
// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, next) => {
  const status = err.statusCode || err.status || 500;
  const isKnown = err instanceof AppError;

  if (status >= 500) {
    logger.error({
      message: 'Request failed with server error',
      requestId: req.requestId,
      method: req.method,
      path: req.path,
      statusCode: status,
      // Avoid logging raw error details that may contain sensitive data.
      error: {
        code: isKnown ? err.code : 'INTERNAL_ERROR',
      },
    });
  }

  res.status(status).json({
    success: false,
    timestamp: new Date().toISOString(),
    status,
    code: isKnown ? err.code : status === 500 ? 'INTERNAL_ERROR' : 'ERROR',
    message: status === 500 ? 'Unexpected error' : err.message,
    path: req.originalUrl,
    requestId: req.requestId,
    errors: isKnown ? err.details : [],
  });
};

module.exports = {
  notFoundHandler,
  errorHandler,
};