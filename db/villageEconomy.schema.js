const {
  sqliteTable,
  integer,
  text,
  primaryKey,
} = require('drizzle-orm/sqlite-core');

const { sql } = require('drizzle-orm');
const { villages } = require('./schema');

const economicActivities = sqliteTable('economic_activities', {
  id: integer('id').primaryKey({ autoIncrement: true }),

  name: text('name').notNull().unique(),

  category: text('category').notNull(),

  createdAt: integer('created_at', { mode: 'timestamp' })
    .notNull()
    .default(sql`(unixepoch())`),
});

const villageEconomicActivities = sqliteTable(
  'village_economic_activities',
  {
    villageId: integer('village_id')
      .notNull()
      .references(() => villages.id, { onDelete: 'cascade' }),

    activityId: integer('activity_id')
      .notNull()
      .references(() => economicActivities.id, { onDelete: 'cascade' }),

    description: text('description'),

    source: text('source'),

    createdAt: integer('created_at', { mode: 'timestamp' })
      .notNull()
      .default(sql`(unixepoch())`),
  },
  (table) => [
    primaryKey({
      columns: [table.villageId, table.activityId],
    }),
  ]
);

module.exports = {
  economicActivities,
  villageEconomicActivities,
};
