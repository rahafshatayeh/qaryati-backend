const GeocodingError = require('./geocodingError');

const BASE_URL = 'https://nominatim.openstreetmap.org/search';

const createNominatimProvider = ({
    userAgent = process.env.GEOCODER_USER_AGENT || 'qaryati-app/1.0 (student project)',
    countryCodes = process.env.GEOCODER_COUNTRY_CODES || 'ps',
    baseUrl = BASE_URL,
} = {}) => ({
    name: 'nominatim',

    // Contract: returns { latitude, longitude, displayName, provider } or null if not found.
    // Throws GeocodingError ({ retryable }) on failure.
    async geocode(query, { signal } = {}) {
        const url = new URL(baseUrl);
        url.search = new URLSearchParams({
            q: query,
            format: 'jsonv2',
            limit: '1',
            countrycodes: countryCodes,
            'accept-language': 'ar',
        }).toString();

        let res;
        try {
            res = await fetch(url, {
                headers: { 'User-Agent': userAgent },
                signal,
            });
        } catch (err) {
            // network failure or timeout (abort): temporary, worth retrying
            throw new GeocodingError('Geocoder unreachable', { retryable: true, cause: err });
        }

        if (!res.ok) {
            const retryable = res.status === 429 || res.status >= 500;
            throw new GeocodingError(`Geocoder responded with ${res.status}`, {
                retryable,
                status: res.status,
            });
        }

        let results;
        try {
            results = await res.json();
        } catch (err) {
            throw new GeocodingError('Geocoder returned an invalid response', { retryable: false, cause: err });
        }

        if (!Array.isArray(results) || results.length === 0) return null;

        const latitude = Number(results[0].lat);
        const longitude = Number(results[0].lon);
        if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
            throw new GeocodingError('Geocoder returned invalid coordinates', { retryable: false });
        }

        return {
            latitude,
            longitude,
            displayName: results[0].display_name,
            provider: 'nominatim',
        };
    },
});

module.exports = { createNominatimProvider };