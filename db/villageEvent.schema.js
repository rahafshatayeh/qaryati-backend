const {sqliteTable, integer, text} = require("drizzle-orm/sqlite-core");
const {sql} = require("drizzle-orm");
const { villages, users } = require('./schema');
const historicalEvents = sqliteTable('historical_events', {
    id: integer('id').primaryKey({ autoIncrement: true }),

    villageId: integer('village_id')
        .notNull()
        .references(() => villages.id, { onDelete: 'cascade' }),

    title: text('title').notNull(),

    description: text('description').notNull(),

    dateYear: text('date_year'),

    source: text('source').notNull(),

    createdAt: integer('created_at', { mode: 'timestamp' })
        .notNull()
        .default(sql`(unixepoch())`),

    updatedAt: integer('updated_at', { mode: 'timestamp' })
        .notNull()
        .default(sql`(unixepoch())`),
});

const historicalEventRequests = sqliteTable('historical_event_requests', {
    id: integer('id').primaryKey({ autoIncrement: true }),

    villageId: integer('village_id')
        .notNull()
        .references(() => villages.id, { onDelete: 'cascade' }),

    actionType: text('action_type').notNull(),

    targetEventId: integer('target_event_id')
        .references(() => historicalEvents.id, { onDelete: 'set null' }),

    targetEventTitle: text('target_event_title'),

    title: text('title').notNull(),

    description: text('description').notNull(),

    eventDate: text('event_date').notNull(),

    source: text('source'),

    userId: integer('user_id')
        .notNull()
        .references(() => users.id, { onDelete: 'cascade' }),

    status: text('status').notNull().default('PENDING'),

    createdAt: integer('created_at', { mode: 'timestamp' })
        .notNull()
        .$defaultFn(() => new Date()),
});

const historicalEventDeletionRequests = sqliteTable('historical_event_deletion_requests', {
    id: integer('id').primaryKey({ autoIncrement: true }),

    villageId: integer('village_id')
        .notNull()
        .references(() => villages.id, { onDelete: 'cascade' }),

    targetEventId: integer('target_event_id')
        .references(() => historicalEvents.id, { onDelete: 'set null' }),

    userId: integer('user_id').notNull(),

    status: text('status').notNull().default('PENDING'),

    createdAt: integer('created_at', { mode: 'timestamp' })
        .notNull()
        .$defaultFn(() => new Date()),
});

module.exports = {
    historicalEvents,
    historicalEventRequests,
    historicalEventDeletionRequests,
};