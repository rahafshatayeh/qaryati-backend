const {sqliteTable, integer, text} = require("drizzle-orm/sqlite-core");
const {sql} = require("drizzle-orm");
const { villages, users } = require('./schema');
const landmarks = sqliteTable('landmarks', {
    id: integer('id').primaryKey({ autoIncrement: true }),

    villageId: integer('village_id')
        .notNull()
        .references(() => villages.id, { onDelete: 'cascade' }),

    name: text('name').notNull(),

    category: text('category').notNull(),
    description: text('description').notNull(),

    imageUrl: text('image_url'),

    source: text('source').notNull(),

    createdAt: integer('created_at', { mode: 'timestamp' })
        .notNull()
        .default(sql`(unixepoch())`),

    updatedAt: integer('updated_at', { mode: 'timestamp' })
        .notNull()
        .default(sql`(unixepoch())`),
});


const landmarkRequests = sqliteTable('landmark_requests', {
    id: integer('id').primaryKey({ autoIncrement: true }),

    villageId: integer('village_id')
        .notNull()
        .references(() => villages.id, { onDelete: 'cascade' }),

    actionType: text('action_type').notNull(),

    targetLandmarkId: integer('target_landmark_id')
        .references(() => landmarks.id, { onDelete: 'set null' }),

    name: text('name').notNull(),

    category: text('category').notNull(),

    description: text('description').notNull(),

    imageUrl: text('image_url'),

    source: text('source'),

    userId: integer('user_id')
        .notNull()
        .references(() => users.id, { onDelete: 'cascade' }),

    status: text('status').notNull().default('PENDING'), // PENDING, APPROVED, REJECTED

    createdAt: integer('created_at', { mode: 'timestamp' })
        .notNull()
        .$defaultFn(() => new Date()),
});

const landmarkDeletionRequests = sqliteTable('landmark_deletion_requests', {
    id: integer('id').primaryKey({ autoIncrement: true }),

    villageId: integer('village_id')
        .notNull()
        .references(() => villages.id, { onDelete: 'cascade' }),

    targetLandmarkId: integer('target_landmark_id')
        .references(() => landmarks.id, { onDelete: 'set null' }), // المعلم المراد حذفه

    userId: integer('user_id')
        .notNull()
        .references(() => users.id, { onDelete: 'cascade' }),

    status: text('status').notNull().default('PENDING'), // PENDING, APPROVED, REJECTED

    createdAt: integer('created_at', { mode: 'timestamp' })
        .notNull()
        .$defaultFn(() => new Date()),
});

module.exports = {
    landmarkRequests,
    landmarks,
    landmarkDeletionRequests,
};