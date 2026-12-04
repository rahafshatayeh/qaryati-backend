const {
  sqliteTable,
  integer,
  text,
  uniqueIndex,
} = require('drizzle-orm/sqlite-core');
const { sql } = require('drizzle-orm');
const { villages, users } = require('./schema');

const populationRecords = sqliteTable(
  'population_records',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),

    villageId: integer('village_id')
      .notNull()
      .references(() => villages.id, { onDelete: 'cascade' }),

    population: integer('population').notNull(),

    // YYYY-MM-DD. If only the year is known, use YYYY-01-01 with datePrecision = 'year'
    referenceDate: text('reference_date').notNull(),

    datePrecision: text('date_precision', { enum: ['year', 'day'] })
      .notNull()
      .default('day'),

    source: text('source').notNull(),

    // optional: document name, page, or link
    sourceReference: text('source_reference'),

    notes: text('notes'),

    createdBy: integer('created_by').references(() => users.id),

    createdAt: integer('created_at', { mode: 'timestamp' })
      .notNull()
      .default(sql`(unixepoch())`),

    updatedAt: integer('updated_at', { mode: 'timestamp' })
      .notNull()
      .default(sql`(unixepoch())`),
  },
  (table) => ({
    // one record per village per reference date; also speeds up history queries
    villageDateUnique: uniqueIndex('uq_population_village_date').on(
      table.villageId,
      table.referenceDate
    ),
  })
);

const populationRecordRequests = sqliteTable('population_record_requests', {
  id: integer('id').primaryKey({ autoIncrement: true }),

  action: text('action', { enum: ['create', 'update', 'delete'] }).notNull(),

  villageId: integer('village_id')
    .notNull()
    .references(() => villages.id, { onDelete: 'cascade' }),

  populationRecordId: integer('population_record_id').references(
    () => populationRecords.id,
    { onDelete: 'cascade' }
  ),

  population: integer('population'),
  referenceDate: text('reference_date'),
  datePrecision: text('date_precision', { enum: ['year', 'day'] }),
  source: text('source'),
  sourceReference: text('source_reference'),
  notes: text('notes'),

  requestedBy: integer('requested_by')
    .notNull()
    .references(() => users.id),

  createdAt: integer('created_at', { mode: 'timestamp' })
    .notNull()
    .default(sql`(unixepoch())`),
});

const populationRecordRequestHistory = sqliteTable(
  'population_record_request_history',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),

    action: text('action', { enum: ['create', 'update', 'delete'] }).notNull(),

    // plain integers (no foreign keys) so history survives deletions
    villageId: integer('village_id').notNull(),
    populationRecordId: integer('population_record_id'),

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
  }
);

module.exports = {
  populationRecords,
  populationRecordRequests,
  populationRecordRequestHistory,
};
