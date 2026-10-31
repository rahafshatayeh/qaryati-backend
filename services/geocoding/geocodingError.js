const { AppError } = require('../../utils/AppError');

class GeocodingError extends AppError {
  constructor(
    message,
    {
      statusCode = 503,
      code = 'GEOCODING_UNAVAILABLE',
      details = [],
      retryable = false,
      upstreamStatus,
      cause,
    } = {}
  ) {
    super(statusCode, code, message, details);
    this.name = 'GeocodingError';
    this.retryable = retryable;
    this.upstreamStatus = upstreamStatus;
    this.cause = cause;
  }
}

module.exports = GeocodingError;
