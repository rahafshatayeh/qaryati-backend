const { sqliteTable, integer, text } = require('drizzle-orm/sqlite-core');
const { sql } = require('drizzle-orm');

const villages = sqliteTable('villages', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  name: text('name').notNull(),
  region: text('region').notNull(),
  population: integer('population').default(0),
  createdAt: text('created_at').default(sql`CURRENT_TIMESTAMP`),
});

module.exports = { villages };
