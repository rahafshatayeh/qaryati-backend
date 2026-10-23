require('dotenv').config();

const required = ['JWT_SECRET'];
const missing = required.filter((key) => !process.env[key]);

if (missing.length > 0) {
    console.error(`Missing required environment variables: ${missing.join(', ')}`);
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
};