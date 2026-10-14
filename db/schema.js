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
  villages,
  villageNames,
  users,
  villageHistory,
  historicalEvents,
  villageOverviewRequests,
  historicalEventRequests,
  villageOverviewDeletionRequests,
  historicalEventDeletionRequests,
  landmarkRequests,
  landmarks,
  landmarkDeletionRequests,
};