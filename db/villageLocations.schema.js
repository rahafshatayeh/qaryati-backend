const {
  sqliteTable,
  integer,
  text,
  real,
  index,
} = require('drizzle-orm/sqlite-core');
const { sql } = require('drizzle-orm');
const { villages, users } = require('./schema');

const villageLocations = sqliteTable(
  'village_locations',
  {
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
  },
  (t) => ({
    coordsIdx: index('idx_village_locations_coords').on(
      t.latitude,
      t.longitude
    ),
  })
);

const neighboringLocations = sqliteTable(
  'neighboring_locations',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),

    villageId: integer('village_id')
      .notNull()
      .references(() => villages.id, { onDelete: 'cascade' }),

    neighborName: text('neighbor_name').notNull(),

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

    updatedAt: integer('updated_at', { mode: 'timestamp' })
      .notNull()
      .default(sql`(unixepoch())`),
  },
  (t) => ({
    villageIdIdx: index('idx_neighboring_locations_village_id').on(t.villageId),
  })
);

const villageLocationRequests = sqliteTable(
  'village_location_requests',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),

    action: text('action', { enum: ['create', 'update', 'delete'] }).notNull(),

    villageId: integer('village_id')
      .notNull()
      .references(() => villages.id, { onDelete: 'cascade' }),

    latitude: real('latitude'),
    longitude: real('longitude'),
    coordinatesSource: text('coordinates_source'),
    locationSummary: text('location_summary'),
    terrain: text('terrain'),
    accessDescription: text('access_description'),
    elevationMeters: real('elevation_meters'),
    landAreaDunums: real('land_area_dunums'),
    measurementsSource: text('measurements_source'),

    requestedBy: integer('requested_by')
      .notNull()
      .references(() => users.id),

    createdAt: integer('created_at', { mode: 'timestamp' })
      .notNull()
      .default(sql`(unixepoch())`),
  },
  (t) => ({
    villageIdIdx: index('idx_village_location_requests_village_id').on(
      t.villageId
    ),
  })
);

const villageLocationHistory = sqliteTable(
  'village_location_history',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),

    action: text('action', { enum: ['create', 'update', 'delete'] }).notNull(),

    villageId: integer('village_id').notNull(), // بدون FK عشان السجل يضل بعد الحذف

    decision: text('decision', { enum: ['approved', 'rejected'] }).notNull(),

    requestedData: text('requested_data', { mode: 'json' }),
    previousData: text('previous_data', { mode: 'json' }),

    requestedBy: integer('requested_by')
      .notNull()
      .references(() => users.id),
    requestedAt: integer('requested_at', { mode: 'timestamp' }).notNull(),

    reviewedBy: integer('reviewed_by')
      .notNull()
      .references(() => users.id),
    reviewNote: text('review_note'),
    reviewedAt: integer('reviewed_at', { mode: 'timestamp' })
      .notNull()
      .default(sql`(unixepoch())`),
  },
  (t) => ({
    villageIdIdx: index('idx_village_location_history_village_id').on(
      t.villageId
    ),
  })
);

const neighboringLocationRequests = sqliteTable(
  'neighboring_location_requests',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),

    action: text('action', { enum: ['create', 'update', 'delete'] }).notNull(),

    villageId: integer('village_id')
      .notNull()
      .references(() => villages.id, { onDelete: 'cascade' }),

    neighboringLocationId: integer('neighboring_location_id').references(
      () => neighboringLocations.id,
      { onDelete: 'cascade' }
    ),

    neighborName: text('neighbor_name'),
    neighborType: text('neighbor_type'),
    direction: text('direction'),
    distanceKm: real('distance_km'),
    sourceInfo: text('source_info'),

    requestedBy: integer('requested_by')
      .notNull()
      .references(() => users.id),

    createdAt: integer('created_at', { mode: 'timestamp' })
      .notNull()
      .default(sql`(unixepoch())`),
  },
  (t) => ({
    villageIdIdx: index('idx_neighboring_location_requests_village_id').on(
      t.villageId
    ),
    neighborIdIdx: index('idx_neighboring_location_requests_neighbor_id').on(
      t.neighboringLocationId
    ),
  })
);

const neighboringLocationHistory = sqliteTable(
  'neighboring_location_history',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),

    action: text('action', { enum: ['create', 'update', 'delete'] }).notNull(),

    villageId: integer('village_id').notNull(),
    neighboringLocationId: integer('neighboring_location_id'),

    decision: text('decision', { enum: ['approved', 'rejected'] }).notNull(),

    requestedData: text('requested_data', { mode: 'json' }),
    previousData: text('previous_data', { mode: 'json' }),

    requestedBy: integer('requested_by')
      .notNull()
      .references(() => users.id),
    requestedAt: integer('requested_at', { mode: 'timestamp' }).notNull(),

    reviewedBy: integer('reviewed_by')
      .notNull()
      .references(() => users.id),
    reviewNote: text('review_note'),
    reviewedAt: integer('reviewed_at', { mode: 'timestamp' })
      .notNull()
      .default(sql`(unixepoch())`),
  },
  (t) => ({
    villageIdIdx: index('idx_neighboring_location_history_village_id').on(
      t.villageId
    ),
  })
);
module.exports = {
  villageLocations,
  neighboringLocations,
  villageLocationRequests,
  villageLocationHistory,
  neighboringLocationRequests,
  neighboringLocationHistory,
};
