const rateLimit = require('express-rate-limit');
const { AppError } = require('../utils/AppError');

const geocodeRateLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  handler: (req, res, next) =>
    next(
      new AppError(
        429,
        'RATE_LIMIT_EXCEEDED',
        'Too many geocoding requests, please try again later'
      )
    ),
});

module.exports = geocodeRateLimiter;
