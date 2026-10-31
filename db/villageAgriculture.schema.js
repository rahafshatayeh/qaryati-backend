const {
  sqliteTable,
  integer,
  text,
  primaryKey,
} = require('drizzle-orm/sqlite-core');
const { sql } = require('drizzle-orm');
const { villages } = require('./schema');

const crops = sqliteTable('crops', {
  id: integer('id').primaryKey({ autoIncrement: true }),

  name: text('name').notNull().unique(),

  createdAt: integer('created_at', { mode: 'timestamp' })
    .notNull()
    .default(sql`(unixepoch())`),
});

const villageCrops = sqliteTable(
  'village_crops',
  {
    villageId: integer('village_id')
      .notNull()
      .references(() => villages.id, { onDelete: 'cascade' }),

    cropId: integer('crop_id')
      .notNull()
      .references(() => crops.id, { onDelete: 'cascade' }),
  },
  (table) => [primaryKey({ columns: [table.villageId, table.cropId] })]
);

module.exports = {
  crops,
  villageCrops,
};
