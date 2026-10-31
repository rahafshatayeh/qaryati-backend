const GeocodingError = require('./geocodingError');

const BASE_URL = 'https://nominatim.openstreetmap.org/search';
const isAbort = (err) => err && err.name === 'AbortError';

const createNominatimProvider = ({
  userAgent = process.env.GEOCODER_USER_AGENT ||
    'qaryati-app/1.0 (student project)',
  countryCodes = process.env.GEOCODER_COUNTRY_CODES || 'ps',
  baseUrl = BASE_URL,
} = {}) => ({
  name: 'nominatim',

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
      if (isAbort(err)) {
        throw new GeocodingError('Geocoding service timed out', {
          statusCode: 504,
          code: 'GEOCODING_TIMEOUT',
          retryable: true,
          cause: err,
        });
      }
      throw new GeocodingError('Geocoding service is unreachable', {
        retryable: true,
        cause: err,
      });
    }

    if (!res.ok) {
      throw new GeocodingError('Geocoding service is temporarily unavailable', {
        retryable: res.status === 429 || res.status >= 500,
        upstreamStatus: res.status,
      });
    }

    let results;
    try {
      results = await res.json();
    } catch (err) {
      if (isAbort(err)) {
        throw new GeocodingError('Geocoding service timed out', {
          statusCode: 504,
          code: 'GEOCODING_TIMEOUT',
          retryable: true,
          cause: err,
        });
      }
      throw new GeocodingError(
        'Geocoding service returned an invalid response',
        {
          statusCode: 502,
          code: 'GEOCODING_BAD_RESPONSE',
          cause: err,
        }
      );
    }

    if (!Array.isArray(results) || results.length === 0) return null;

    const latitude = Number(results[0].lat);
    const longitude = Number(results[0].lon);
    if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
      throw new GeocodingError(
        'Geocoding service returned invalid coordinates',
        {
          statusCode: 502,
          code: 'GEOCODING_BAD_RESPONSE',
        }
      );
    }

    return {
      latitude,
      longitude,
      displayName: String(results[0].display_name ?? '').replace(
        /[\u200E\u200F]/g,
        ''
      ),
      provider: 'nominatim',
    };
  },
});

module.exports = { createNominatimProvider };
