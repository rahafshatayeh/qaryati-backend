const {sqliteTable, integer, text} = require("drizzle-orm/sqlite-core");
const {sql} = require("drizzle-orm");
const { villages, users } = require('./schema');
const villageHistory = sqliteTable('village_history', {
    id: integer('id').primaryKey({ autoIncrement: true }),

    villageId: integer('village_id')
        .notNull()
        .unique()
        .references(() => villages.id, { onDelete: 'cascade' }),

    overview: text('overview').notNull(),

    source: text('source').notNull(),

    createdAt: integer('created_at', { mode: 'timestamp' })
        .notNull()
        .default(sql`(unixepoch())`),

    updatedAt: integer('updated_at', { mode: 'timestamp' })
        .notNull()
        .default(sql`(unixepoch())`),
});

const villageOverviewRequests = sqliteTable('village_overview_requests', {
    id: integer('id').primaryKey({ autoIncrement: true }),

    villageId: integer('village_id')
        .notNull()
        .references(() => villages.id, { onDelete: 'cascade' }),

    actionType: text('action_type').notNull(),

    overview: text('overview').notNull(),

    source: text('source'),

    userId: integer('user_id').notNull(),

    status: text('status').notNull().default('PENDING'),

    createdAt: integer('created_at', { mode: 'timestamp' })
        .notNull()
        .$defaultFn(() => new Date()),
});


const villageOverviewDeletionRequests = sqliteTable('village_overview_deletion_requests', {
    id: integer('id').primaryKey({ autoIncrement: true }),

    villageId: integer('village_id')
        .notNull()
        .references(() => villages.id, { onDelete: 'cascade' }),

    userId: integer('user_id')
        .notNull()
        .references(() => users.id, { onDelete: 'cascade' }),

    status: text('status').notNull().default('PENDING'),

    createdAt: integer('created_at', { mode: 'timestamp' })
        .notNull()
        .$defaultFn(() => new Date()),
});

module.exports = {
    villageHistory,
    villageOverviewRequests,
    villageOverviewDeletionRequests,
};