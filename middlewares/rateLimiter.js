const rateLimit = require('express-rate-limit');
const { AppError } = require('../utils/AppError');
const { isTest } = require('../config');

// Configurable so load tests can raise/disable it. Defaults = production values.
// NEVER set RATE_LIMIT_DISABLED=true in production.
const disabled = process.env.RATE_LIMIT_DISABLED === 'true';
const apiMax = Number(process.env.RATE_LIMIT_MAX) || 300;
const authMax = Number(process.env.AUTH_RATE_LIMIT_MAX) || 20;

const handler = (req, res, next) =>
  next(
    new AppError(
      429,
      'TOO_MANY_REQUESTS',
      'Too many requests, please try again later'
    )
  );

const base = {
  windowMs: 15 * 60 * 1000,
  skip: () => isTest || disabled,
  standardHeaders: true,
  legacyHeaders: false,
  handler,
};

const apiLimiter = rateLimit({ ...base, limit: apiMax });
const authLimiter = rateLimit({ ...base, limit: authMax });

module.exports = { apiLimiter, authLimiter };
