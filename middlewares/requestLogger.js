
const { randomUUID } = require('crypto');
const logger = require('../utils/logger');

const requestLogger = (req, res, next) => {
  const startTime = process.hrtime.bigint();

  const incomingRequestId = req.get('x-request-id');

  const isValidRequestId =
    typeof incomingRequestId === 'string' &&
    incomingRequestId.length <= 100 &&
    /^[a-zA-Z0-9._:-]+$/.test(incomingRequestId);

  req.requestId = isValidRequestId
    ? incomingRequestId
    : randomUUID();

  res.setHeader('X-Request-ID', req.requestId);

  res.on('finish', () => {
    const durationMs =
      Number(process.hrtime.bigint() - startTime) / 1e6;

    const logData = {
      message: 'HTTP request completed',
      requestId: req.requestId,
      method: req.method,
      path: req.path,
      statusCode: res.statusCode,
      durationMs: Number(durationMs.toFixed(2)),
    };

    if (res.statusCode >= 400) {
      logger.warn(logData);
    } else {
      logger.info(logData);
    }
  });

  next();
};

module.exports = requestLogger;
