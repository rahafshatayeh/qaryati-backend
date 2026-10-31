const GeocodingError = require('./geocodingError');

const MAX_QUERY_LENGTH = 200;
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const createGeocodingService = ({
  provider,
  timeoutMs = 5000,
  maxRetries = 2,
  backoffMs = 500,
  minIntervalMs = 1000,
  maxQueueWaitMs = 5000,
  cacheTtlMs = 24 * 60 * 60 * 1000,
  cacheMaxSize = 500,
} = {}) => {
  if (!provider || typeof provider.geocode !== 'function') {
    throw new Error('A geocoding provider with a geocode() method is required');
  }

  const cache = new Map();
  const readCache = (key) => {
    const hit = cache.get(key);
    if (!hit) return undefined;
    if (hit.expiresAt < Date.now()) {
      cache.delete(key);
      return undefined;
    }
    return hit.value;
  };

  const writeCache = (key, value) => {
    if (cache.size >= cacheMaxSize) cache.delete(cache.keys().next().value);
    cache.set(key, { value, expiresAt: Date.now() + cacheTtlMs });
  };

  let nextSlot = 0;
  const waitForRateLimit = async () => {
    const now = Date.now();
    const startAt = Math.max(now, nextSlot);
    const wait = startAt - now;
    if (wait > maxQueueWaitMs) {
      throw new GeocodingError(
        'Geocoding service is busy, please try again later',
        {
          code: 'GEOCODING_BUSY',
          retryable: false,
        }
      );
    }
    nextSlot = startAt + minIntervalMs;
    if (wait > 0) await sleep(wait);
  };

  const callWithTimeout = async (query) => {
    await waitForRateLimit();
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      return await provider.geocode(query, { signal: controller.signal });
    } finally {
      clearTimeout(timer);
    }
  };

  const fetchWithRetry = async (key, query) => {
    let lastError;
    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      try {
        const result = await callWithTimeout(query);
        writeCache(key, result);
        return result;
      } catch (err) {
        lastError = err;
        const canRetry = err instanceof GeocodingError ? err.retryable : false;
        if (!canRetry || attempt === maxRetries) break;
        await sleep(backoffMs * 2 ** attempt);
      }
    }
    if (lastError instanceof GeocodingError) throw lastError;
    throw new GeocodingError('Geocoding failed', { cause: lastError });
  };

  const inflight = new Map();

  const geocode = async (rawQuery) => {
    const query = String(rawQuery ?? '')
      .trim()
      .replace(/\s+/g, ' ');
    if (!query) {
      throw new GeocodingError('Query is required', {
        statusCode: 400,
        code: 'GEOCODING_QUERY_INVALID',
        details: [{ field: 'query', message: 'Query is required' }],
      });
    }
    if (query.length > MAX_QUERY_LENGTH) {
      throw new GeocodingError('Query is too long', {
        statusCode: 400,
        code: 'GEOCODING_QUERY_INVALID',
        details: [
          {
            field: 'query',
            message: `Query must be at most ${MAX_QUERY_LENGTH} characters`,
          },
        ],
      });
    }

    const key = query.toLowerCase();

    const cached = readCache(key);
    if (cached !== undefined) {
      return cached ? { ...cached, cached: true } : null;
    }

    let pending = inflight.get(key);
    if (!pending) {
      pending = fetchWithRetry(key, query).finally(() => inflight.delete(key));
      inflight.set(key, pending);
    }

    const result = await pending;
    return result ? { ...result, cached: false } : null;
  };

  return { geocode, clearCache: () => cache.clear() };
};

module.exports = { createGeocodingService };
