const { createGeocodingService } = require('./geocodingService');
const { createNominatimProvider } = require('./nominatimProvider');
const GeocodingError = require('./geocodingError');

// To switch provider later: replace this line only.
const geocodingService = createGeocodingService({
    provider: createNominatimProvider(),
    timeoutMs: Number(process.env.GEOCODER_TIMEOUT_MS) || 5000,
});

module.exports = { geocodingService, createGeocodingService, GeocodingError };