require('dotenv').config();
const repo = require('../repositories/villageRepository');
const { db } = require('../db');

const time = (label, fn, n = 200) => {
  fn(); // warm-up
  const t = process.hrtime.bigint();
  for (let i = 0; i < n; i++) fn();
  const ms = Number(process.hrtime.bigint() - t) / 1e6 / n;
  console.log(`${label.padEnd(28)} ${ms.toFixed(3)} ms`);
};

time('getVillageById', () => repo.getVillageById(5000));
time('list (governorate)', () =>
  repo.getAllVillages({
    limit: 50,
    offset: 0,
    sortBy: 'currentName',
    order: 'asc',
    governorate: 'Nablus',
  })
);
time('search rows', () =>
  repo.getAllVillages({
    limit: 50,
    offset: 0,
    sortBy: 'currentName',
    order: 'asc',
    search: 'دير',
  })
);
time('search count', () => repo.countVillages({ search: 'دير' }));
time('list count', () => repo.countVillages({ governorate: 'Nablus' }));

console.log(
  db.$client
    .prepare(
      `EXPLAIN QUERY PLAN
  SELECT * FROM villages
  WHERE current_name LIKE '%دير%' OR english_name LIKE '%دير%'
     OR id IN (SELECT village_id FROM village_names WHERE name LIKE '%دير%')
  ORDER BY current_name LIMIT 50`
    )
    .all()
);
