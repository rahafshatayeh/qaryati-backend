const {
  eq,
  and,
  asc,
  desc,
  gte,
  lte,
  lt,
  gt,
  ne,
  count,
} = require('drizzle-orm');
const { db } = require('../db');
const {
  populationRecords,
  populationRecordRequestHistory,
} = require('../db/populationRecords.schema');

const RECORD_FIELDS = [
  'population',
  'referenceDate',
  'datePrecision',
  'source',
  'sourceReference',
  'notes',
];

const buildConditions = (villageId, { from, to } = {}) => {
  const conditions = [eq(populationRecords.villageId, villageId)];
  if (from) conditions.push(gte(populationRecords.referenceDate, from));
  if (to) conditions.push(lte(populationRecords.referenceDate, to));
  return and(...conditions);
};

const getRecordsByVillage = (
  villageId,
  { from, to, order = 'asc', limit, offset }
) => {
  const sortOrder = order === 'desc' ? desc : asc;

  return db
    .select()
    .from(populationRecords)
    .where(buildConditions(villageId, { from, to }))
    .orderBy(sortOrder(populationRecords.referenceDate))
    .limit(limit)
    .offset(offset)
    .all();
};

const countRecordsByVillage = (villageId, filters) =>
  db
    .select({ total: count() })
    .from(populationRecords)
    .where(buildConditions(villageId, filters))
    .get().total;

const getLatestRecord = (villageId) =>
  db
    .select()
    .from(populationRecords)
    .where(eq(populationRecords.villageId, villageId))
    .orderBy(desc(populationRecords.referenceDate))
    .limit(1)
    .get();

const getRecordById = (id) =>
  db.select().from(populationRecords).where(eq(populationRecords.id, id)).get();

const getRecordByVillageAndDate = (villageId, referenceDate) =>
  db
    .select()
    .from(populationRecords)
    .where(
      and(
        eq(populationRecords.villageId, villageId),
        eq(populationRecords.referenceDate, referenceDate)
      )
    )
    .get();

// closest record before / after a date (used by the consistency rules).
// excludeId lets us ignore the record we are updating.
const getPreviousRecord = (villageId, referenceDate, excludeId) => {
  const conditions = [
    eq(populationRecords.villageId, villageId),
    lt(populationRecords.referenceDate, referenceDate),
  ];
  if (excludeId) conditions.push(ne(populationRecords.id, excludeId));

  return db
    .select()
    .from(populationRecords)
    .where(and(...conditions))
    .orderBy(desc(populationRecords.referenceDate))
    .limit(1)
    .get();
};

const getNextRecord = (villageId, referenceDate, excludeId) => {
  const conditions = [
    eq(populationRecords.villageId, villageId),
    gt(populationRecords.referenceDate, referenceDate),
  ];
  if (excludeId) conditions.push(ne(populationRecords.id, excludeId));

  return db
    .select()
    .from(populationRecords)
    .where(and(...conditions))
    .orderBy(asc(populationRecords.referenceDate))
    .limit(1)
    .get();
};

// ---- low-level writes that take a transaction (also used by approvals) ----
const insertRecord = (tx, data) =>
  tx.insert(populationRecords).values(data).returning().get();

const updateRecordRow = (tx, id, data) =>
  tx
    .update(populationRecords)
    .set({ ...data, updatedAt: new Date() })
    .where(eq(populationRecords.id, id))
    .returning()
    .get();

const deleteRecordRow = (tx, id) =>
  tx.delete(populationRecords).where(eq(populationRecords.id, id)).run();

const logDirectChange = (
  tx,
  {
    action,
    villageId,
    populationRecordId,
    requestedData,
    previousData,
    adminId,
  }
) => {
  const now = new Date();

  tx.insert(populationRecordRequestHistory)
    .values({
      action,
      villageId,
      populationRecordId: populationRecordId ?? null,
      decision: 'approved',
      requestedData: requestedData ?? null,
      previousData: previousData ?? null,
      requestedBy: adminId,
      requestedAt: now,
      reviewedBy: adminId,
      reviewNote: 'Direct admin change',
      reviewedAt: now,
    })
    .run();
};

// ---- direct admin changes (written to history in the same transaction) ----
const createRecord = (villageId, data, adminId) =>
  db.transaction((tx) => {
    const record = insertRecord(tx, { ...data, villageId, createdBy: adminId });

    logDirectChange(tx, {
      action: 'create',
      villageId,
      populationRecordId: record.id,
      requestedData: data,
      adminId,
    });

    return record;
  });

const updateRecord = (id, data, adminId) =>
  db.transaction((tx) => {
    const previous = tx
      .select()
      .from(populationRecords)
      .where(eq(populationRecords.id, id))
      .get();
    if (!previous) return undefined;

    const record = updateRecordRow(tx, id, data);

    logDirectChange(tx, {
      action: 'update',
      villageId: previous.villageId,
      populationRecordId: id,
      requestedData: data,
      previousData: previous,
      adminId,
    });

    return record;
  });

const deleteRecord = (id, adminId) =>
  db.transaction((tx) => {
    const previous = tx
      .select()
      .from(populationRecords)
      .where(eq(populationRecords.id, id))
      .get();
    if (!previous) return undefined;

    deleteRecordRow(tx, id);

    logDirectChange(tx, {
      action: 'delete',
      villageId: previous.villageId,
      populationRecordId: id,
      previousData: previous,
      adminId,
    });

    return previous;
  });

module.exports = {
  RECORD_FIELDS,
  getRecordsByVillage,
  countRecordsByVillage,
  getLatestRecord,
  getRecordById,
  getRecordByVillageAndDate,
  getPreviousRecord,
  getNextRecord,
  insertRecord,
  updateRecordRow,
  deleteRecordRow,
  createRecord,
  updateRecord,
  deleteRecord,
};
