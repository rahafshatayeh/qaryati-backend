// Fills the DB with fake villages + population records for load testing.
// Usage:  node scripts/seedPerf.js [count]     (default 10000)
//         node scripts/seedPerf.js --clean      (removes only the seeded rows)
require('dotenv').config();
const { db } = require('../db');

const MARK = 'PERF_SEED'; // stored in municipality, used to find/remove seeded rows
const sqlite = db.$client;

if (process.argv.includes('--clean')) {
  const r = sqlite
    .prepare('DELETE FROM villages WHERE municipality = ?')
    .run(MARK);
  console.log(
    `Removed ${r.changes} seeded villages (cascade removes their children).`
  );
  process.exit(0);
}

const count = Number(process.argv[2]) || 10000;
const govs = [
  'Nablus',
  'Ramallah',
  'Hebron',
  'Jenin',
  'Tulkarm',
  'Bethlehem',
  'Qalqilya',
  'Salfit',
];
const words = [
  'بيت',
  'دير',
  'كفر',
  'عين',
  'خربة',
  'جبل',
  'وادي',
  'تل',
  'سلوان',
  'عقربا',
  'بورين',
  'حوارة',
];
const pick = (a) => a[Math.floor(Math.random() * a.length)];

const insVillage = sqlite.prepare(
  `INSERT INTO villages (current_name, english_name, governorate, municipality) VALUES (?, ?, ?, ?)`
);
const insName = sqlite.prepare(
  `INSERT INTO village_names (village_id, name, type, source) VALUES (?, ?, ?, ?)`
);
const insPop = sqlite.prepare(
  `INSERT INTO population_records (village_id, population, reference_date, date_precision, source)
   VALUES (?, ?, ?, 'year', 'perf-seed')`
);

const run = sqlite.transaction(() => {
  for (let i = 1; i <= count; i++) {
    const { lastInsertRowid: id } = insVillage.run(
      `${pick(words)} ${pick(words)} ${i}`,
      `Village ${i}`,
      pick(govs),
      MARK
    );
    insName.run(id, `${pick(words)} ${i}`, 'alternative', 'perf-seed');
    let pop = 300 + Math.floor(Math.random() * 3000);
    for (const year of ['1997', '2007', '2017']) {
      insPop.run(id, pop, `${year}-01-01`);
      pop = Math.round(pop * (1.1 + Math.random() * 0.3)); // stays far below the 4x rule
    }
  }
});

console.time('seed');
run();
console.timeEnd('seed');
console.log(
  `Inserted ${count} villages (municipality="${MARK}"). Undo: node scripts/seedPerf.js --clean`
);
