const { eq, and, desc } = require('drizzle-orm');
const { db } = require('../db');
const {
  populationRecords,
  populationRecordRequests,
  populationRecordRequestHistory,
} = require('../db/populationRecords.schema');
const recordRepository = require('./populationRecordRepository');

const { RECORD_FIELDS } = recordRepository;

const extractRecordData = (request) =>
  Object.fromEntries(
    RECORD_FIELDS.filter(
      (field) => request[field] !== null && request[field] !== undefined
    ).map((field) => [field, request[field]])
  );

const createRequest = (requestData) =>
  db.insert(populationRecordRequests).values(requestData).returning().get();

const getRequestById = (id) =>
  db
    .select()
    .from(populationRecordRequests)
    .where(eq(populationRecordRequests.id, id))
    .get();

const getRequestsByUser = (userId) =>
  db
    .select()
    .from(populationRecordRequests)
    .where(eq(populationRecordRequests.requestedBy, userId))
    .orderBy(desc(populationRecordRequests.createdAt))
    .all();

const getPendingRequests = () =>
  db
    .select()
    .from(populationRecordRequests)
    .orderBy(desc(populationRecordRequests.createdAt))
    .all();

const findPendingDuplicate = ({
  action,
  villageId,
  populationRecordId,
  referenceDate,
}) => {
  const conditions = [
    eq(populationRecordRequests.action, action),
    eq(populationRecordRequests.villageId, villageId),
  ];

  if (action === 'create') {
    conditions.push(eq(populationRecordRequests.referenceDate, referenceDate));
  } else {
    conditions.push(
      eq(populationRecordRequests.populationRecordId, populationRecordId)
    );
  }

  return db
    .select()
    .from(populationRecordRequests)
    .where(and(...conditions))
    .get();
};

const reviewRequest = ({ request, decision, adminId, reviewNote }) =>
  db.transaction((tx) => {
    const requestedData = extractRecordData(request);

    const previousData = request.populationRecordId
      ? (tx
          .select()
          .from(populationRecords)
          .where(eq(populationRecords.id, request.populationRecordId))
          .get() ?? null)
      : null;

    let record = null;

    if (decision === 'approved') {
      if (request.action === 'create') {
        record = recordRepository.insertRecord(tx, {
          ...requestedData,
          villageId: request.villageId,
          createdBy: request.requestedBy,
        });
      } else if (request.action === 'update') {
        record = recordRepository.updateRecordRow(
          tx,
          request.populationRecordId,
          requestedData
        );
      } else {
        recordRepository.deleteRecordRow(tx, request.populationRecordId);
        record = previousData;
      }
    }

    tx.insert(populationRecordRequestHistory)
      .values({
        action: request.action,
        villageId: request.villageId,
        populationRecordId: request.populationRecordId ?? record?.id ?? null,
        decision,
        requestedData: request.action === 'delete' ? null : requestedData,
        previousData,
        requestedBy: request.requestedBy,
        requestedAt: request.createdAt,
        reviewedBy: adminId,
        reviewNote: reviewNote ?? null,
      })
      .run();

    tx.delete(populationRecordRequests)
      .where(eq(populationRecordRequests.id, request.id))
      .run();

    return { decision, record };
  });

module.exports = {
  extractRecordData,
  createRequest,
  getRequestById,
  getRequestsByUser,
  getPendingRequests,
  findPendingDuplicate,
  reviewRequest,
};
