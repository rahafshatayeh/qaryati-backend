const requestRepository = require('../repositories/populationRecordRequestRepository');
const populationRecordService = require('./populationRecordService');
const { RECORD_FIELDS } = require('../repositories/populationRecordRepository');
const { Errors } = require('../utils/AppError');
const { invalidatePopulation } = require('../utils/cache');

const pickRecordFields = (data = {}) =>
  Object.fromEntries(
    RECORD_FIELDS.filter((field) => data[field] !== undefined).map((field) => [
      field,
      data[field],
    ])
  );

const submitRequest = (
  userId,
  villageId,
  { action, populationRecordId, data }
) => {
  populationRecordService.assertActionIsPossible(action, {
    villageId,
    recordId: populationRecordId,
    data,
  });

  const duplicate = requestRepository.findPendingDuplicate({
    action,
    villageId,
    populationRecordId,
    referenceDate: data?.referenceDate,
  });
  if (duplicate) throw Errors.populationRequestAlreadyPending();

  return requestRepository.createRequest({
    ...pickRecordFields(data),
    action,
    villageId,
    populationRecordId: populationRecordId ?? null,
    requestedBy: userId,
  });
};

const getMyRequests = (userId) => requestRepository.getRequestsByUser(userId);

const getPendingRequests = () => requestRepository.getPendingRequests();

const review = (requestId, decision, adminId, reviewNote) => {
  const request = requestRepository.getRequestById(requestId);
  if (!request) throw Errors.requestNotFound();

  if (decision === 'approved') {
    populationRecordService.assertActionIsPossible(request.action, {
      villageId: request.villageId,
      recordId: request.populationRecordId,
      data: requestRepository.extractRecordData(request),
    });
  }

  const result = requestRepository.reviewRequest({
    request,
    decision,
    adminId,
    reviewNote,
  });
  // an approval changes the village's records; a rejection changes nothing
  if (decision === 'approved') invalidatePopulation(request.villageId);
  return result;
};

module.exports = { submitRequest, getMyRequests, getPendingRequests, review };
