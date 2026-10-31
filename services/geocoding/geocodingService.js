const GeocodingError = require('./geocodingError');

const MAX_QUERY_LENGTH = 200;
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const createGeocodingService = ({
    provider,
    timeoutMs = 5000,
    maxRetries = 2,
    backoffMs = 500,
    minIntervalMs = 1000, // Nominatim policy: max 1 request/second
    cacheTtlMs = 24 * 60 * 60 * 1000,
    cacheMaxSize = 500,
} = {}) => {
    if (!provider || typeof provider.geocode !== 'function') {
        throw new Error('A geocoding provider with a geocode() method is required');
    }

    // ---------- Cache (in-memory, TTL + max size) ----------
    const cache = new Map(); // key -> { value, expiresAt }

    const readCache = (key) => {
        const hit = cache.get(key);
        if (!hit) return undefined;
        if (hit.expiresAt < Date.now()) {
            cache.delete(key);
            return undefined;
        }
        return hit.value; // may be null (cached "not found")
    };

    const writeCache = (key, value) => {
        if (cache.size >= cacheMaxSize) cache.delete(cache.keys().next().value); // evict oldest
        cache.set(key, { value, expiresAt: Date.now() + cacheTtlMs });
    };

    // ---------- Rate limit (spacing between outgoing requests) ----------
    let nextSlot = 0;
    const waitForRateLimit = async () => {
        const now = Date.now();
        const wait = Math.max(0, nextSlot - now);
        nextSlot = Math.max(now, nextSlot) + minIntervalMs;
        if (wait > 0) await sleep(wait);
    };

    // ---------- One attempt with timeout ----------
    const callWithTimeout = async (query) => {
        await waitForRateLimit(); // waiting in line is not counted in the timeout
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), timeoutMs);
        try {
            return await provider.geocode(query, { signal: controller.signal });
        } finally {
            clearTimeout(timer);
        }
    };

    // ---------- Public API ----------
    const geocode = async (rawQuery) => {
        const query = String(rawQuery ?? '').trim().replace(/\s+/g, ' ');
        if (!query) throw new GeocodingError('Query is required', { httpStatus: 400 });
if (query.length > MAX_QUERY_LENGTH) throw new GeocodingError('Query is too long', { httpStatus: 400 });
        const key = query.toLowerCase();
        const cached = readCache(key);
        if (cached !== undefined) {
            return cached ? { ...cached, cached: true } : null;
        }

        let lastError;
        for (let attempt = 0; attempt <= maxRetries; attempt++) {
            try {
                const result = await callWithTimeout(query);
                writeCache(key, result); // "not found" (null) is cached too
                return result ? { ...result, cached: false } : null;
            } catch (err) {
                lastError = err;
                const canRetry = err instanceof GeocodingError ? err.retryable : false;
                if (!canRetry || attempt === maxRetries) break;
                await sleep(backoffMs * 2 ** attempt); // 500ms, then 1000ms
            }
        }

        if (lastError instanceof GeocodingError) {
    lastError.httpStatus = lastError.httpStatus || 503;
    throw lastError;
}
throw new GeocodingError('Geocoding failed', { retryable: false, httpStatus: 503, cause: lastError });
    };

    return { geocode, clearCache: () => cache.clear() };
};

module.exports = { createGeocodingService };