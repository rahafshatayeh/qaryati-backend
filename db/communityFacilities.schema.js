const {
  sqliteTable,
  integer,
  text,
  index,
  uniqueIndex,
} = require('drizzle-orm/sqlite-core');

const { sql } = require('drizzle-orm');
const { villages } = require('./schema');

const communityFacilities = sqliteTable(
  'community_facilities',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),

    villageId: integer('village_id')
      .notNull()
      .references(() => villages.id, { onDelete: 'cascade' }),

    name: text('name').notNull(),

    type: text('type').notNull(),

    description: text('description'),

    source: text('source'),

    createdAt: integer('created_at', { mode: 'timestamp' })
      .notNull()
      .default(sql`(unixepoch())`),
  },
  (table) => [
    index('idx_community_facilities_village').on(table.villageId),
    index('idx_community_facilities_type').on(table.type),
    uniqueIndex('uq_community_facilities_village_name').on(
      table.villageId,
      table.name
    ),
  ],
);

module.exports = {
  communityFacilities,
};