const { sqliteTable, integer, text, index } = require('drizzle-orm/sqlite-core');
const { sql } = require('drizzle-orm');

const villages = sqliteTable(
    'villages',
    {
      id: integer('id').primaryKey({ autoIncrement: true }),

      currentName: text('current_name').notNull(),

      englishName: text('english_name'),

      governorate: text('governorate').notNull(),

      municipality: text('municipality'),

      nameMeaning: text('name_meaning'),

      nameOrigin: text('name_origin'),

      createdAt: integer('created_at', { mode: 'timestamp' })
          .notNull()
          .default(sql`(unixepoch())`),

      updatedAt: integer('updated_at', { mode: 'timestamp' })
          .notNull()
          .default(sql`(unixepoch())`),
    },
    (table) => ({
      governorateIdx: index('idx_villages_governorate').on(table.governorate),
      currentNameIdx: index('idx_villages_current_name').on(table.currentName),
    })
);

const villageNames = sqliteTable(
    'village_names',
    {
      id: integer('id').primaryKey({ autoIncrement: true }),

      villageId: integer('village_id')
            .notNull()
            .references(() => villages.id, { onDelete: 'cascade' }),

      name: text('name').notNull(),

      type: text('type').notNull(),

      source: text('source'),

      createdAt: integer('created_at', { mode: 'timestamp' })
          .notNull()
          .default(sql`(unixepoch())`),

      updatedAt: integer('updated_at', { mode: 'timestamp' })
          .notNull()
          .default(sql`(unixepoch())`),
    },
    (table) => ({
      villageIdIdx: index('idx_village_names_village_id').on(table.villageId),
    })
);

const users = sqliteTable('users', {
  id: integer('id').primaryKey({ autoIncrement: true }),

  username: text('username').notNull().unique(),

  email: text('email').notNull().unique(),

  passwordHash: text('password_hash').notNull(),

  role: text('role', {
    enum: ['Admin', 'User'],
  })
      .notNull()
      .default('User'),

  createdAt: integer('created_at', { mode: 'timestamp' })
      .notNull()
      .default(sql`(unixepoch())`),

  updatedAt: integer('updated_at', { mode: 'timestamp' })
      .notNull()
      .default(sql`(unixepoch())`),
});



const villageRequests = sqliteTable('village_requests', {
    id: integer('id').primaryKey({ autoIncrement: true }),

    action: text('action', { enum: ['create', 'update', 'delete'] }).notNull(),

    villageId: integer('village_id').references(() => villages.id, { onDelete: 'cascade' }),

    currentName: text('current_name'),
    englishName: text('english_name'),
    governorate: text('governorate'),
    municipality: text('municipality'),
    nameMeaning: text('name_meaning'),
    nameOrigin: text('name_origin'),

    requestedBy: integer('requested_by')
        .notNull()
        .references(() => users.id),

    createdAt: integer('created_at', { mode: 'timestamp' })
        .notNull()
        .default(sql`(unixepoch())`),
});

const villageRequestHistory = sqliteTable('village_request_history', {
    id: integer('id').primaryKey({ autoIncrement: true }),

    action: text('action', { enum: ['create', 'update', 'delete'] }).notNull(),

    villageId: integer('village_id'),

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


const villageNameRequests = sqliteTable('village_name_requests', {
    id: integer('id').primaryKey({ autoIncrement: true }),

    action: text('action', { enum: ['create', 'update', 'delete'] }).notNull(),

    villageId: integer('village_id')
        .notNull()
        .references(() => villages.id, { onDelete: 'cascade' }),

    villageNameId: integer('village_name_id').references(() => villageNames.id, {
        onDelete: 'cascade',
    }),

    name: text('name'),
    type: text('type'),
    source: text('source'),

    requestedBy: integer('requested_by')
        .notNull()
        .references(() => users.id),

    createdAt: integer('created_at', { mode: 'timestamp' })
        .notNull()
        .default(sql`(unixepoch())`),
});

const villageNameRequestHistory = sqliteTable('village_name_request_history', {
    id: integer('id').primaryKey({ autoIncrement: true }),

    action: text('action', { enum: ['create', 'update', 'delete'] }).notNull(),

    villageId: integer('village_id').notNull(),
    villageNameId: integer('village_name_id'),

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

module.exports = {
    villages,
    villageNames,
    users,
    villageRequests,
    villageRequestHistory,
    villageNameRequests,
    villageNameRequestHistory,
};