require('dotenv').config();

const required = ['JWT_SECRET'];
const missing = required.filter((key) => !process.env[key]);

if (missing.length > 0) {
  console.error(
    `Missing required environment variables: ${missing.join(', ')}`
  );
  process.exit(1);
}

module.exports = {
  port: Number(process.env.PORT) || 3000,
  jwtSecret: process.env.JWT_SECRET,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '24h',
  bcryptRounds: Number(process.env.BCRYPT_ROUNDS) || 10,
  corsOrigin: process.env.CORS_ORIGIN || '*',
  dbFile: process.env.DB_FILE || 'sqlite.db',
  isTest: process.env.NODE_ENV === 'test',
  
  // In-memory cache for Geography and Population reads (see utils/cache.js).
  // Off in tests by default so each test sees fresh data; set CACHE_ENABLED=true to force it.
  cacheEnabled:
    process.env.CACHE_ENABLED !== undefined
      ? process.env.CACHE_ENABLED === 'true'
      : process.env.NODE_ENV !== 'test',
  cacheTtlSeconds: Number(process.env.CACHE_TTL_SECONDS) || 60,
  cacheMaxEntries: Number(process.env.CACHE_MAX_ENTRIES) || 1000,

};
