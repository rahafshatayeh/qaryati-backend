const config = require('../config');

/**
 * Small in-memory TTL cache with a size cap (oldest entry is evicted first).
 *
 * - Only non-null values are cached, so "not found" is never remembered.
 * - Keys are namespaced strings ("population:12:latest") so a whole group can
 *   be dropped with deleteByPrefix() when the underlying data changes.
 * - When `enabled` is false every call goes straight to the loader.
 */
const createCache = ({
  ttlMs = 60 * 1000,
  maxSize = 1000,
  enabled: initiallyEnabled = true,
  now = Date.now,
} = {}) => {
  let enabled = initiallyEnabled;
  const store = new Map();
  const counters = { hits: 0, misses: 0, evictions: 0 };

  const get = (key) => {
    if (!enabled) return undefined;
    const entry = store.get(key);
    if (!entry) return undefined;
    if (entry.expiresAt <= now()) {
      store.delete(key);
      return undefined;
    }
    return entry.value;
  };

  const set = (key, value, customTtlMs) => {
    if (!enabled || value === undefined || value === null) return;
    if (!store.has(key) && store.size >= maxSize) {
      store.delete(store.keys().next().value);
      counters.evictions += 1;
    }
    store.set(key, { value, expiresAt: now() + (customTtlMs ?? ttlMs) });
  };

  // Read-through helper: return the cached value or load, store and return it.
  const wrap = (key, loader, customTtlMs) => {
    const cached = get(key);
    if (cached !== undefined) {
      counters.hits += 1;
      return cached;
    }
    counters.misses += 1;
    const value = loader();
    set(key, value, customTtlMs);
    return value;
  };

  const deleteKey = (key) => store.delete(key);

  const deleteByPrefix = (prefix) => {
    let removed = 0;
    for (const key of store.keys()) {
      if (key.startsWith(prefix)) {
        store.delete(key);
        removed += 1;
      }
    }
    return removed;
  };

  const clear = () => {
    store.clear();
    counters.hits = 0;
    counters.misses = 0;
    counters.evictions = 0;
  };

  const stats = () => ({ ...counters, size: store.size, enabled });

  // Turning the cache off also empties it, so nothing stale survives a switch.
  const setEnabled = (value) => {
    enabled = Boolean(value);
    if (!enabled) store.clear();
  };

  return {
    get,
    set,
    wrap,
    delete: deleteKey,
    deleteByPrefix,
    clear,
    stats,
    setEnabled,
  };
};

// One shared cache for the whole app. Configured from config/index.js.
const appCache = createCache({
  ttlMs: config.cacheTtlSeconds * 1000,
  maxSize: config.cacheMaxEntries,
  enabled: config.cacheEnabled,
});

// ---- Feature 3: population records ----------------------------------------
const populationKey = (villageId, suffix) =>
  `population:${villageId}:${suffix}`;

const invalidatePopulation = (villageId) =>
  appCache.deleteByPrefix(`population:${villageId}:`);

// ---- Feature 2: geography ---------------------------------------------------
const locationKey = (villageId, kind) => `location:${villageId}:${kind}`;
const neighborsKey = (villageId) => `neighbors:${villageId}:list`;
const nearbyKey = ({ lat, lng, radiusKm, limit, offset }) =>
  `nearby:${lat}:${lng}:${radiusKm}:${limit}:${offset}`;

// A village location changed: its own reads and every "nearby" search are stale.
const invalidateLocation = (villageId) => {
  appCache.deleteByPrefix(`location:${villageId}:`);
  appCache.deleteByPrefix('nearby:');
};

const invalidateNeighbors = (villageId) =>
  appCache.deleteByPrefix(`neighbors:${villageId}:`);
// ---- villages list / search -------------------------------------------------
const villagesListKey = (params) => `villages:list:${JSON.stringify(params)}`;
const invalidateVillages = () => appCache.deleteByPrefix('villages:');
module.exports = {
  createCache,
  appCache,
  villagesListKey,
  invalidateVillages,
  populationKey,
  invalidatePopulation,
  locationKey,
  neighborsKey,
  nearbyKey,
  invalidateLocation,
  invalidateNeighbors,
};
