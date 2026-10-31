class GeocodingError extends Error {
    constructor(message, { retryable = false, status, httpStatus, cause } = {}) {
        super(message);
        this.name = 'GeocodingError';
        this.retryable = retryable;
        this.status = status;          
        this.httpStatus = httpStatus;  
        this.cause = cause;
    }
}

module.exports = GeocodingError;