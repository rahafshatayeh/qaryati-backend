const { migrate } = require('drizzle-orm/better-sqlite3/migrator');
const { db } = require('../db');

migrate(db, { migrationsFolder: './drizzle' });
