const { sqliteTable, integer, text } = require('drizzle-orm/sqlite-core');
const { sql } = require('drizzle-orm');

const villages = sqliteTable('villages', {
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
});

const villageNames = sqliteTable('village_names', {
  id: integer('id').primaryKey({ autoIncrement: true }),

  villageId: integer('village_id')
      .notNull()
      .references(() => villages.id),

  name: text('name').notNull(),

  type: text('type').notNull(),

  source: text('source'),

  createdAt: integer('created_at', { mode: 'timestamp' })
      .notNull()
      .default(sql`(unixepoch())`),

  updatedAt: integer('updated_at', { mode: 'timestamp' })
      .notNull()
      .default(sql`(unixepoch())`),
});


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


module.exports = {
  villages,
  villageNames,
  users,
};