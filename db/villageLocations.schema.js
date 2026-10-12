const { sqliteTable, integer, text, real } = require('drizzle-orm/sqlite-core');
const { sql } = require('drizzle-orm');
const { villages } = require('./schema');

const villageLocations = sqliteTable('village_locations', {
  id: integer('id').primaryKey({ autoIncrement: true }),

  villageId: integer('village_id')
      .notNull()
      .unique()
      .references(() => villages.id, { onDelete: 'cascade' }),
  latitude: real('latitude').notNull(),

  longitude: real('longitude').notNull(),

  coordinatesSource: text('coordinates_source').notNull(),

  locationSummary: text('location_summary').notNull(),

  terrain: text('terrain'),

  accessDescription: text('access_description'),

  elevationMeters: real('elevation_meters'),

  landAreaDunums: real('land_area_dunums'),

  measurementsSource: text('measurements_source'),

  createdAt: integer('created_at', { mode: 'timestamp' })
      .notNull()
      .default(sql`(unixepoch())`),

  updatedAt: integer('updated_at', { mode: 'timestamp' })
      .notNull()
      .default(sql`(unixepoch())`),
});



const neighboringLocations = sqliteTable('neighboring_locations', {
  id: integer('id').primaryKey({ autoIncrement: true }),

  villageId: integer('village_id')
    .notNull()
    .references(() => villages.id, { onDelete: 'cascade' }),

  neighborName: text('neighbor_name').notNull(),

  // Type of neighbor (e.g., 'village', 'city', 'town')
  neighborType: text('neighbor_type'),

  // Direction (e.g., 'north', 'south-east')
  direction: text('direction'),

  // Distance in kilometers
  distanceKm: real('distance_km'),

  // Source information (Provenance & Source tracking)
  sourceInfo: text('source_info'),

  createdAt: integer('created_at', { mode: 'timestamp' })
    .notNull()
    .default(sql`(unixepoch())`),
    updatedAt: integer('updated_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
});


module.exports = { villageLocations, neighboringLocations };