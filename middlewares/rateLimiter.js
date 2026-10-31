const rateLimit = require('express-rate-limit');
const { AppError } = require('../utils/AppError');
const { isTest } = require('../config');

const handler = (req, res, next) =>
  next(
    new AppError(
      429,
      'TOO_MANY_REQUESTS',
      'Too many requests, please try again later'
    )
  );

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 300,
  skip: () => isTest,
  standardHeaders: true,
  legacyHeaders: false,
  handler,
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  skip: () => isTest,
  standardHeaders: true,
  legacyHeaders: false,
  handler,
});

module.exports = { apiLimiter, authLimiter };
