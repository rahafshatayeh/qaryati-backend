const Database = require('better-sqlite3');
const config = require('../drizzle.config.js');

const cfg = config.default || config;
const raw =
  process.argv[2] || cfg.dbCredentials?.url || cfg.dbCredentials?.file;
if (!raw) {
  console.error(
    'Could not find DB path in drizzle.config.js. Pass it: node scripts/checkTables.js ./path/to/db'
  );
  process.exit(1);
}

const dbPath = String(raw).replace(/^file:/, '');
console.log('DB file:', dbPath);

const db = new Database(dbPath, { readonly: true });
console.log(
  db
    .prepare(
      "select name from sqlite_master where type = 'table' and name like 'population%'"
    )
    .all()
);
