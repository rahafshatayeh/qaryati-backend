const requestRepository = require('../repositories/neighboringLocationRequestRepository');
const neighborRepository = require('../repositories/neighboringLocationRepository');
const villageRepository = require('../repositories/villageRepository');
const { Errors } = require('../utils/AppError');
const { invalidateNeighbors } = require('../utils/cache');

const pickNeighborFields = (data = {}) =>
  Object.fromEntries(
    requestRepository.NEIGHBOR_FIELDS.filter(
      (field) => data[field] !== undefined
    ).map((field) => [field, data[field]])
  );

const assertActionIsPossible = (action, villageId, neighboringLocationId) => {
  if (action === 'create') return;

  const existing = neighborRepository.getNeighboringLocationById(
    neighboringLocationId
  );
  if (!existing || existing.villageId !== villageId) {
    throw Errors.neighboringLocationNotFound();
  }
};

const submitRequest = (
  userId,
  { action, villageId, neighboringLocationId, data }
) => {
  const village = villageRepository.getVillageById(villageId);
  if (!village) throw Errors.villageNotFound();

  assertActionIsPossible(action, villageId, neighboringLocationId);

  return requestRepository.createRequest({
    ...pickNeighborFields(data),
    action,
    villageId,
    neighboringLocationId: neighboringLocationId ?? null,
    requestedBy: userId,
  });
};

const getMyRequests = (userId) => requestRepository.getRequestsByUser(userId);

const getPendingRequests = () => requestRepository.getPendingRequests();

const review = (requestId, decision, adminId, reviewNote) => {
  const request = requestRepository.getRequestById(requestId);
  if (!request) throw Errors.requestNotFound();

  if (decision === 'approved') {
    assertActionIsPossible(
      request.action,
      request.villageId,
      request.neighboringLocationId
    );
  }

  const result = requestRepository.reviewRequest({
    request,
    decision,
    adminId,
    reviewNote,
  });
  if (decision === 'approved') invalidateNeighbors(request.villageId);
  return result;
};

module.exports = { submitRequest, getMyRequests, getPendingRequests, review };
