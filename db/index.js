const Database = require('better-sqlite3');
const { drizzle } = require('drizzle-orm/better-sqlite3');

const sqlite = new Database('sqlite.db');

sqlite.pragma('foreign_keys = ON');

const db = drizzle(sqlite);

module.exports = { db };