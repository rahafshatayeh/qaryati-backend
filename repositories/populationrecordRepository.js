const { db } = require('../db');
const { and, asc, desc, eq, gt, gte, lt, lte, ne, sql } = require('drizzle-orm');
const {
  populationRecords,
  populationRecordRequestHistory,
} = require('../db/populationRecords.schema');

// ---------------------------------------------------------------------------
// Reads
// ---------------------------------------------------------------------------

const buildVillageFilter = (villageId, { from, to } = {}) => {
  const conditions = [eq(populationRecords.villageId, villageId)];
  if (from) conditions.push(gte(populationRecords.referenceDate, from));
  if (to) conditions.push(lte(populationRecords.referenceDate, to));
  return and(...conditions);
};

// Chronological order (oldest first). Change asc -> desc for newest first.
const getRecordsByVillage = (
  villageId,
  { from, to, limit = 50, offset = 0 } = {}
) => {
  return db
    .select()
    .from(populationRecords)
    .where(buildVillageFilter(villageId, { from, to }))
    .orderBy(asc(populationRecords.referenceDate))
    .limit(limit)
    .offset(offset)
    .all();
};

const countRecordsByVillage = (villageId, { from, to } = {}) => {
  const row = db
    .select({ total: sql`count(*)` })
    .from(populationRecords)
    .where(buildVillageFilter(villageId, { from, to }))
    .get();
  return Number(row.total);
};

const getLatestRecord = (villageId) => {
  return db
    .select()
    .from(populationRecords)
    .where(eq(populationRecords.villageId, villageId))
    .orderBy(desc(populationRecords.referenceDate))
    .limit(1)
    .get();
};

const getRecordById = (id) => {
  return db
    .select()
    .from(populationRecords)
    .where(eq(populationRecords.id, id))
    .get();
};

// Used for the duplicate check (same village + same reference date)
const getRecordByVillageAndDate = (villageId, referenceDate) => {
  return db
    .select()
    .from(populationRecords)
    .where(
      and(
        eq(populationRecords.villageId, villageId),
        eq(populationRecords.referenceDate, referenceDate)
      )
    )
    .get();
};

// Closest record before and after a date, for the consistency (jump) check.
// Pass excludeId when updating, so a record is not compared with itself.
const getNeighborRecords = (villageId, referenceDate, excludeId) => {
  const base = [eq(populationRecords.villageId, villageId)];
  if (excludeId !== undefined && excludeId !== null) {
    base.push(ne(populationRecords.id, excludeId));
  }

  const previous = db
    .select()
    .from(populationRecords)
    .where(and(...base, lt(populationRecords.referenceDate, referenceDate)))
    .orderBy(desc(populationRecords.referenceDate))
    .limit(1)
    .get();

  const next = db
    .select()
    .from(populationRecords)
    .where(and(...base, gt(populationRecords.referenceDate, referenceDate)))
    .orderBy(asc(populationRecords.referenceDate))
    .limit(1)
    .get();

  return { previous: previous ?? null, next: next ?? null };
};

// ---------------------------------------------------------------------------
// Low-level writes. They take an executor (db or tx) so that a caller that is
// already inside a transaction (for example reviewing a request) can reuse them.
// ---------------------------------------------------------------------------

const insertRecord = (exec, data) => {
  return exec.insert(populationRecords).values(data).returning().get();
};

const updateRecordById = (exec, id, data) => {
  return exec
    .update(populationRecords)
    .set({ ...data, updatedAt: new Date() })
    .where(eq(populationRecords.id, id))
    .returning()
    .get();
};

const deleteRecordById = (exec, id) => {
  exec.delete(populationRecords).where(eq(populationRecords.id, id)).run();
};

const selectRecordById = (exec, id) => {
  return exec
    .select()
    .from(populationRecords)
    .where(eq(populationRecords.id, id))
    .get();
};

// ---------------------------------------------------------------------------
// History
// ---------------------------------------------------------------------------

const logHistoryEntry = (tx, entry) => {
  tx.insert(populationRecordRequestHistory)
    .values({
      action: entry.action,
      villageId: entry.villageId,
      populationRecordId: entry.populationRecordId ?? null,
      decision: entry.decision,
      requestedData: entry.requestedData ?? null,
      previousData: entry.previousData ?? null,
      requestedBy: entry.requestedBy,
      requestedAt: entry.requestedAt ?? new Date(),
      reviewedBy: entry.reviewedBy,
      reviewNote: entry.reviewNote ?? null,
    })
    .run();
};

const logPopulationChange = (
  tx,
  { action, villageId, populationRecordId, requestedData, previousData, adminId }
) => {
  logHistoryEntry(tx, {
    action,
    villageId,
    populationRecordId,
    decision: 'approved',
    requestedData,
    previousData,
    requestedBy: adminId,
    reviewedBy: adminId,
    reviewNote: 'Direct admin change',
  });
};

// ---------------------------------------------------------------------------
// Direct admin changes (write the record and its history in one transaction)
// ---------------------------------------------------------------------------

// recordData must include villageId
const createPopulationRecord = (recordData, adminId) => {
  return db.transaction((tx) => {
    const created = insertRecord(tx, { ...recordData, createdBy: adminId });

    logPopulationChange(tx, {
      action: 'create',
      villageId: created.villageId,
      populationRecordId: created.id,
      requestedData: recordData,
      adminId,
    });

    return created;
  });
};

const updatePopulationRecordById = (id, recordData, adminId) => {
  return db.transaction((tx) => {
    const previous = selectRecordById(tx, id);
    if (!previous) return undefined;

    const updated = updateRecordById(tx, id, recordData);

    logPopulationChange(tx, {
      action: 'update',
      villageId: previous.villageId,
      populationRecordId: id,
      requestedData: recordData,
      previousData: previous,
      adminId,
    });

    return updated;
  });
};

const deletePopulationRecordById = (id, adminId) => {
  return db.transaction((tx) => {
    const previous = selectRecordById(tx, id);
    if (!previous) return undefined;

    deleteRecordById(tx, id);

    logPopulationChange(tx, {
      action: 'delete',
      villageId: previous.villageId,
      populationRecordId: id,
      previousData: previous,
      adminId,
    });

    return previous;
  });
};

module.exports = {
  getRecordsByVillage,
  countRecordsByVillage,
  getLatestRecord,
  getRecordById,
  getRecordByVillageAndDate,
  getNeighborRecords,
  insertRecord,
  updateRecordById,
  deleteRecordById,
  selectRecordById,
  logHistoryEntry,
  logPopulationChange,
  createPopulationRecord,
  updatePopulationRecordById,
  deletePopulationRecordById,
};