const { AppError } = require('../utils/AppError');

const notFoundHandler = (req, res, next) => {
  next(
    new AppError(404, 'ROUTE_NOT_FOUND', `Route ${req.originalUrl} not found`)
  );
};

const errorHandler = (err, req, res, next) => {
  const status = err.statusCode || err.status || 500;
  const isKnown = err instanceof AppError;
  if (status === 500) console.error(err);
  if (err.name === 'GeocodingError') {
    const status = err.httpStatus || 503;
    return res.status(status).json({
      message:
        status === 503
          ? 'Geocoding service temporarily unavailable'
          : err.message,
    });
  }
  res.status(status).json({
    success: false,
    timestamp: new Date().toISOString(),
    status,
    code: isKnown ? err.code : status === 500 ? 'INTERNAL_ERROR' : 'ERROR',
    message: status === 500 ? 'Unexpected error' : err.message,
    path: req.originalUrl,
    errors: isKnown ? err.details : [],
  });
};

module.exports = { notFoundHandler, errorHandler };
