require('dotenv').config();

const { defineConfig } = require('drizzle-kit');

module.exports = defineConfig({
  schema: ['./db/schema.js', './db/*.schema.js'],
  out: './drizzle',
  dialect: 'sqlite',
  dbCredentials: {
    url: process.env.DB_FILE || 'sqlite.db',
  },
});
