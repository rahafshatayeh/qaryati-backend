const { sqliteTable, integer, text } = require('drizzle-orm/sqlite-core');
const { sql } = require('drizzle-orm');

const culturalCharacteristics = sqliteTable('cultural_characteristics', {
    id: integer('id').primaryKey({ autoIncrement: true }),
    villageId: integer('village_id').notNull(),
    title: text('title').notNull(),
    category: text('category').notNull(),
    description: text('description').notNull(),
    source: text('source'),
    createdAt: integer('created_at', { mode: 'timestamp' }).$defaultFn(() => new Date()),
    updatedAt: integer('updated_at', { mode: 'timestamp' }).$defaultFn(() => new Date())
});

const culturalCharacteristicRequests = sqliteTable('cultural_characteristic_requests', {
    id: integer('id').primaryKey({ autoIncrement: true }),
    userId: integer('user_id').notNull(),
    villageId: integer('village_id').notNull(),
    actionType: text('action_type').notNull(),
    targetCharacteristicId: integer('target_characteristic_id'),
    title: text('title').notNull(),
    category: text('category').notNull(),
    description: text('description').notNull(),
    source: text('source'),
    status: text('status').notNull().default('PENDING'),
    createdAt: integer('created_at', { mode: 'timestamp' }).$defaultFn(() => new Date())
});

const culturalCharacteristicDeletionRequests = sqliteTable('cultural_characteristic_deletion_requests', {
    id: integer('id').primaryKey({ autoIncrement: true }),
    userId: integer('user_id').notNull(),
    villageId: integer('village_id').notNull(),
    targetCharacteristicId: integer('target_characteristic_id').notNull(),
    status: text('status').notNull().default('PENDING'),
    createdAt: integer('created_at', { mode: 'timestamp' }).$defaultFn(() => new Date())
});

module.exports = {
    culturalCharacteristicDeletionRequests,
    culturalCharacteristicRequests,
    culturalCharacteristics
};