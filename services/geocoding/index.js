const { createGeocodingService } = require('./geocodingService');
const { createNominatimProvider } = require('./nominatimProvider');
const GeocodingError = require('./geocodingError');

const geocodingService = createGeocodingService({
  provider: createNominatimProvider(),
  timeoutMs: Number(process.env.GEOCODER_TIMEOUT_MS) || 5000,
  maxRetries: Number(process.env.GEOCODER_MAX_RETRIES) || 2,
});

module.exports = { geocodingService, createGeocodingService, GeocodingError };
