const Database = require('better-sqlite3');
const { drizzle } = require('drizzle-orm/better-sqlite3');
const { dbFile } = require('../config');

const sqlite = new Database(dbFile);

sqlite.pragma('foreign_keys = ON');

const db = drizzle(sqlite);

module.exports = { db };
