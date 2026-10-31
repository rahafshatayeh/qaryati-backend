const { sqliteTable, integer, text, index } = require('drizzle-orm/sqlite-core');
const { sql } = require('drizzle-orm');
const { villages, users } = require('./schema');
const heritageTypes = [
    'archaeological_site',
    'traditional_building',
    'spring',
    'religious_site',
    'viewpoint',
    'other',
];

const culturalCategories = ['craft', 'food', 'agricultural_practice', 'other'];

const requestColumns = () => ({
    id: integer('id').primaryKey({ autoIncrement: true }),
    action: text('action', { enum: ['create', 'update', 'delete'] }).notNull(),
    requestedBy: integer('requested_by')
        .notNull()
        .references(() => users.id),
    createdAt: integer('created_at', { mode: 'timestamp' })
        .notNull()
        .default(sql`(unixepoch())`),
});

const historyColumns = () => ({
    id: integer('id').primaryKey({ autoIncrement: true }),
    action: text('action', { enum: ['create', 'update', 'delete'] }).notNull(),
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
});


const villageHistories = sqliteTable('village_histories', {
    id: integer('id').primaryKey({ autoIncrement: true }),
    villageId: integer('village_id')
        .notNull()
        .unique()
        .references(() => villages.id, { onDelete: 'cascade' }),
    overview: text('overview').notNull(),
    source: text('source'),
    createdAt: integer('created_at', { mode: 'timestamp' })
        .notNull()
        .default(sql`(unixepoch())`),
    updatedAt: integer('updated_at', { mode: 'timestamp' })
        .notNull()
        .default(sql`(unixepoch())`),
});

const historicalEvents = sqliteTable(
    'historical_events',
    {
        id: integer('id').primaryKey({ autoIncrement: true }),
        villageId: integer('village_id')
            .notNull()
            .references(() => villages.id, { onDelete: 'cascade' }),
        title: text('title').notNull(),
        description: text('description'),
        eventYear: integer('event_year').notNull(),
        source: text('source'),
        createdAt: integer('created_at', { mode: 'timestamp' })
            .notNull()
            .default(sql`(unixepoch())`),
        updatedAt: integer('updated_at', { mode: 'timestamp' })
            .notNull()
            .default(sql`(unixepoch())`),
    },
    (table) => ({
        villageYearIdx: index('idx_historical_events_village_year').on(table.villageId, table.eventYear),
    })
);

const heritageSites = sqliteTable(
    'heritage_sites',
    {
        id: integer('id').primaryKey({ autoIncrement: true }),
        villageId: integer('village_id')
            .notNull()
            .references(() => villages.id, { onDelete: 'cascade' }),
        name: text('name').notNull(),
        description: text('description'),
        type: text('type', { enum: heritageTypes }).notNull(),
        source: text('source'),
        createdAt: integer('created_at', { mode: 'timestamp' })
            .notNull()
            .default(sql`(unixepoch())`),
        updatedAt: integer('updated_at', { mode: 'timestamp' })
            .notNull()
            .default(sql`(unixepoch())`),
    },
    (table) => ({
        villageTypeIdx: index('idx_heritage_sites_village_type').on(table.villageId, table.type),
    })
);
const culturalItems = sqliteTable(
    'cultural_items',
    {
        id: integer('id').primaryKey({ autoIncrement: true }),
        villageId: integer('village_id')
            .notNull()
            .references(() => villages.id, { onDelete: 'cascade' }),
        name: text('name').notNull(),
        description: text('description'),
        category: text('category', { enum: culturalCategories }).notNull(),
        source: text('source'),
        createdAt: integer('created_at', { mode: 'timestamp' })
            .notNull()
            .default(sql`(unixepoch())`),
        updatedAt: integer('updated_at', { mode: 'timestamp' })
            .notNull()
            .default(sql`(unixepoch())`),
    },
    (table) => ({
        villageCategoryIdx: index('idx_cultural_items_village_category').on(table.villageId, table.category),
    })
);


const villageHistoryRequests = sqliteTable('village_history_requests', {
    ...requestColumns(),
    villageId: integer('village_id')
        .notNull()
        .references(() => villages.id, { onDelete: 'cascade' }),
    villageHistoryId: integer('village_history_id').references(() => villageHistories.id, {
        onDelete: 'cascade',
    }),
    overview: text('overview'),
    source: text('source'),
});

const historicalEventRequests = sqliteTable('historical_event_requests', {
    ...requestColumns(),
    villageId: integer('village_id')
        .notNull()
        .references(() => villages.id, { onDelete: 'cascade' }),
    historicalEventId: integer('historical_event_id').references(() => historicalEvents.id, {
        onDelete: 'cascade',
    }),
    title: text('title'),
    description: text('description'),
    eventYear: integer('event_year'),
    source: text('source'),
});

const heritageSiteRequests = sqliteTable('heritage_site_requests', {
    ...requestColumns(),
    villageId: integer('village_id')
        .notNull()
        .references(() => villages.id, { onDelete: 'cascade' }),
    heritageSiteId: integer('heritage_site_id').references(() => heritageSites.id, {
        onDelete: 'cascade',
    }),
    name: text('name'),
    description: text('description'),
    type: text('type', { enum: heritageTypes }),
    source: text('source'),
});

const culturalItemRequests = sqliteTable('cultural_item_requests', {
    ...requestColumns(),
    villageId: integer('village_id')
        .notNull()
        .references(() => villages.id, { onDelete: 'cascade' }),
    culturalItemId: integer('cultural_item_id').references(() => culturalItems.id, {
        onDelete: 'cascade',
    }),
    name: text('name'),
    description: text('description'),
    category: text('category', { enum: culturalCategories }),
    source: text('source'),
});


const villageHistoryRequestHistory = sqliteTable('village_history_request_history', {
    ...historyColumns(),
    villageId: integer('village_id').notNull(),
    villageHistoryId: integer('village_history_id'),
});

const historicalEventRequestHistory = sqliteTable('historical_event_request_history', {
    ...historyColumns(),
    villageId: integer('village_id').notNull(),
    historicalEventId: integer('historical_event_id'),
});

const heritageSiteRequestHistory = sqliteTable('heritage_site_request_history', {
    ...historyColumns(),
    villageId: integer('village_id').notNull(),
    heritageSiteId: integer('heritage_site_id'),
});

const culturalItemRequestHistory = sqliteTable('cultural_item_request_history', {
    ...historyColumns(),
    villageId: integer('village_id').notNull(),
    culturalItemId: integer('cultural_item_id'),
});

module.exports = {
    villageHistories,
    historicalEvents,
    heritageSites,
    culturalItems,
    villageHistoryRequests,
    historicalEventRequests,
    heritageSiteRequests,
    culturalItemRequests,
    villageHistoryRequestHistory,
    historicalEventRequestHistory,
    heritageSiteRequestHistory,
    culturalItemRequestHistory,
    heritageTypes,
    culturalCategories,
};